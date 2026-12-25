import { isActive, type Account } from "@/lib/accounts";
import type { Category } from "@/lib/categories";
import { parseCsv, unescapeFormula } from "@/lib/csv";
import {
  addMonths,
  getDayOfMonth,
  getMonth,
  isDate,
  isMonth,
} from "@/lib/dates";
import type { Goal } from "@/lib/goals";
import { getAmountError, rupeesToPaise } from "@/lib/money";
import { getSalaryMonth, lateSalaryDay, type Payday } from "@/lib/payday";
import {
  getExpenseLabel,
  incomeSources,
  maxNoteLength,
  type Expense,
  type ExpenseDetails,
  type FormDetails,
  type IncomeSource,
  type PaymentMethod,
  type RefundDetails,
  type Transaction,
  type TransactionDetails,
} from "@/lib/transactions";

export const maxFileSize = 5 * 1024 * 1024;
export const maxRows = 5000;

// Bank statements start with the account's details, above the table.
const rowsBeforeTable = 40;

// What each column can hold, and the names that banks and other apps use for it.
export const fields = {
  date: { label: "Date", names: [/^date$/, /date/] },
  type: {
    label: "Type",
    names: [
      /^(type|kind|transaction type)$/,
      /^(dr|debit) ?\/ ?(cr|credit)$/,
      /^(cr|credit) ?\/ ?(dr|debit)$/,
    ],
  },
  moneyIn: {
    label: "Money in",
    names: [/^(money in|received|income)$/, /deposit/, /\bcredit\b(?! card)/],
  },
  amount: {
    label: "Amount or money out",
    names: [
      /withdraw|money out|^spent$/,
      /\bdebit\b(?! card)/,
      /amount|\bamt\b/,
    ],
  },
  category: { label: "Category", names: [/categor/] },
  paidWith: {
    label: "Paid with",
    names: [/paid with/, /payment|method|\bmode\b/],
  },
  note: {
    label: "Note",
    names: [
      /^notes?$/,
      /narration|description|remark|details|particulars|memo/,
    ],
  },
  month: { label: "Month", names: [/^month$/] },
  goal: { label: "Goal", names: [/^goal$/] },
  account: { label: "Account", names: [/^(from )?account( name)?$/] },
  toAccount: { label: "To account", names: [/^to account$/] },
  refundFor: { label: "Refund for", names: [/^refund for$/] },
};

type ReadRefund = Omit<RefundDetails, "refundOf"> & {
  refundFor: string;
};

export type Field = keyof typeof fields;
export const fieldNames = Object.keys(fields) as Field[];
export type Columns = Partial<Record<Field, number>>;

export type Table = { headers: string[]; rows: string[][]; columns: Columns };

function guessColumns(headers: string[]) {
  const names = headers.map((header) =>
    header.toLowerCase().replace(/[._]/g, " ").trim(),
  );
  const columns: Columns = {};
  for (const field of fieldNames)
    for (const pattern of fields[field].names) {
      const isFree = (index: number) => !Object.values(columns).includes(index);
      const index = names.findIndex(
        (name, index) => isFree(index) && pattern.test(name),
      );
      if (index === -1) continue;
      columns[field] = index;
      break;
    }
  return columns;
}

function hasNeededColumns({ date, amount, moneyIn }: Columns) {
  return date !== undefined && (amount ?? moneyIn) !== undefined;
}

export function readTable(text: string): Table | undefined {
  const all = parseCsv(text);
  const found = all
    .slice(0, rowsBeforeTable)
    .findIndex((row) => hasNeededColumns(guessColumns(row)));
  const start = Math.max(0, found);
  const headers = all[start];
  const rows = all.slice(start + 1);
  if (!headers || rows.length === 0) return undefined;
  return { headers, rows, columns: guessColumns(headers) };
}

// undefined when it isn't text, such as an Excel file.
export function decodeFile(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe)
    return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff)
    return new TextDecoder("utf-16be").decode(bytes);
  if (bytes.subarray(0, 4096).includes(0)) return undefined;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const monthNames = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

function getMonthNumber(name: string) {
  return monthNames.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

function toYear(text: string) {
  return text.length === 2 ? `20${text}` : text;
}

function toDate(year: string, month: string | number, day: string) {
  const twoDigits = (value: string | number) => String(value).padStart(2, "0");
  const date = `${toYear(year)}-${twoDigits(month)}-${twoDigits(day)}`;
  return isDate(date) ? date : undefined;
}

function readDate(text: string, isMonthFirst = false) {
  // Drops a time at the end and a weekday at the start.
  const date = text
    .replace(/[T ,]+\d{1,2}:\d{2}.*$/, "")
    .replace(/^[a-z]+,\s*(?=\d)/i, "")
    .trim();

  const yearFirst =
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(date) ??
    /^(20\d\d)(\d\d)(\d\d)$/.exec(date);
  if (yearFirst) return toDate(yearFirst[1], yearFirst[2], yearFirst[3]);

  const numbers = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})$/.exec(date);
  if (numbers) {
    const [, first, second, year] = numbers;
    return isMonthFirst
      ? toDate(year, first, second)
      : toDate(year, second, first);
  }

  const dayAndName =
    /^(\d{1,2})[-/. ]*([a-z]{3,9})[-/., ]*(\d{4}|\d{2})$/i.exec(date);
  if (dayAndName)
    return toDate(dayAndName[3], getMonthNumber(dayAndName[2]), dayAndName[1]);

  const nameAndDay = /^([a-z]{3,9})[-/. ]*(\d{1,2})[-/, ]+(\d{4}|\d{2})$/i.exec(
    date,
  );
  if (nameAndDay)
    return toDate(nameAndDay[3], getMonthNumber(nameAndDay[1]), nameAndDay[2]);
}

// "2026-12", or "Dec-26" as spreadsheets like to show it.
function readMonth(text: string) {
  if (isMonth(text)) return text;
  const match = /^([a-z]{3,9})[- ](\d{4}|\d{2})$/i.exec(text);
  return match
    ? toDate(match[2], getMonthNumber(match[1]), "1")?.slice(0, 7)
    : undefined;
}

// "1,500.00 Dr", "(1,500)", "-1500" and "₹1,500" are all in use.
function readAmount(text: string) {
  const plain = text.replace(/−/g, "-").replace(/\s|₹|inr|rs\.?/gi, "");
  const match = /^([(+-]?)([\d,]*\.?\d*)\)?(cr|dr)?\.?$/i.exec(plain);
  const paise = match ? rupeesToPaise(match[2]) : undefined;
  if (!match || paise === undefined) return undefined;

  const [, sign, , letters] = match;
  let direction: "in" | "out" | "minus" | undefined;
  if (letters) direction = letters.toLowerCase() === "cr" ? "in" : "out";
  else if (sign) direction = sign === "+" ? "in" : "minus";
  return { paise, direction };
}

const inWords = ["received", "income", "credit", "cr", "deposit", "in"];
const savedWords = ["saved", "saving", "savings"];
const transferWords = ["transferred", "transfer"];
const refundWords = ["refund", "refunded"];
const outWords = ["spent", "expense", "debit", "dr", "withdrawal", "out"];

type UnknownCategory = {
  // In lower case. Empty when the file doesn't say.
  key: string;
  name: string;
  count: number;
  suggestedId: string;
};

type ReadOptions = {
  categories: Category[];
  paymentMethods: PaymentMethod[];
  goals: Goal[];
  accounts: Account[];
  payday: Payday;
  // Used when a row doesn't say how it was paid.
  paymentMethodId: string;
  accountId: string | null;
  // What they picked for category names the app doesn't know.
  pickedCategories: Record<string, string>;
};

function toKey(text: string) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function findByName<Item extends { name: string }>(
  items: Item[],
  name: string,
) {
  return items.find((item) => toKey(item.name) === toKey(name));
}

export function readTransactions(
  { rows, columns }: Table,
  options: ReadOptions,
) {
  const { categories, paymentMethods, goals, accounts, payday } = options;
  const transactions: FormDetails[] = [];
  const refunds: ReadRefund[] = [];
  const problems: { row: string; reason: string }[] = [];
  const unknownCategories = new Map<string, UnknownCategory>();
  const unknownAccounts = new Set<string>();

  function getCell(row: string[], field: Field) {
    const column = columns[field];
    return column === undefined
      ? ""
      : unescapeFormula(row[column] ?? "").trim();
  }

  // Indian files put the day first, unless this one only makes sense otherwise.
  const dates = rows.map((row) => getCell(row, "date"));
  const countUnread = (isMonthFirst: boolean) =>
    dates.filter((date) => !readDate(date, isMonthFirst)).length;
  const isMonthFirst = countUnread(true) < countUnread(false);

  // One amount column with minuses: those went out, so the others came in.
  const hasMinuses =
    columns.moneyIn === undefined &&
    rows.some(
      (row) => readAmount(getCell(row, "amount"))?.direction === "minus",
    );

  function getCategory(name: string, isSaved: boolean) {
    const known = findByName(categories, name);
    if (known) return known;

    const key = toKey(name);
    const active = categories.filter(({ isArchived }) => !isArchived);
    const suggested =
      active.find(({ id }) => id === (isSaved ? "other-savings" : "other")) ??
      active[0];
    const unknown = unknownCategories.get(key);
    unknownCategories.set(key, {
      key,
      name,
      count: (unknown?.count ?? 0) + 1,
      suggestedId: unknown?.suggestedId ?? suggested.id,
    });
    return (
      categories.find(({ id }) => id === options.pickedCategories[key]) ??
      suggested
    );
  }

  // A name that isn't one of their accounts is reported instead of guessed.
  function getAccountId(name: string) {
    if (!name) return null;
    const account = findByName(accounts, name);
    if (!account) unknownAccounts.add(name);
    return account?.id ?? null;
  }

  function getIncomeMonth(date: string, source: IncomeSource, text: string) {
    if (source !== "salary") return getMonth(date);
    const month = readMonth(text);
    const next = addMonths(getMonth(date), 1);
    if (month === getMonth(date)) return month;
    if (month === next && getDayOfMonth(date) >= lateSalaryDay) return month;
    return getSalaryMonth(date, payday);
  }

  // Gives the transaction, or why the row can't be used.
  function readRow(row: string[]): FormDetails | ReadRefund | string {
    const dateText = getCell(row, "date");
    const date = readDate(dateText, isMonthFirst);
    if (!date) return dateText ? "We can't read the date" : "No date";

    const outText = getCell(row, "amount");
    const inText = getCell(row, "moneyIn");
    const out = readAmount(outText);
    const moneyIn = readAmount(inText);
    if ((outText && !out) || (inText && !moneyIn))
      return "We can't read the amount";
    const cameIn = Boolean(moneyIn?.paise);
    if (cameIn && out?.paise) return "It has money in and money out";
    const amount = cameIn ? moneyIn : out;
    if (!amount?.paise) return "No amount";
    if (getAmountError(String(amount.paise / 100)))
      return "The amount is too high";

    const type = toKey(getCell(row, "type")).replace(/^money /, "");
    const isTransfer = transferWords.includes(type);
    if (
      type &&
      !isTransfer &&
      ![...inWords, ...savedWords, ...refundWords, ...outWords].includes(type)
    )
      return `We don't know the type "${type}"`;

    function getIsIncome() {
      if (type) return inWords.includes(type);
      if (cameIn || columns.moneyIn !== undefined) return cameIn;
      return amount?.direction === "in" || (hasMinuses && !amount?.direction);
    }

    const categoryName = getCell(row, "category");
    const note = getCell(row, "note")
      .replace(/\s+/g, " ")
      .slice(0, maxNoteLength)
      .trim();
    const accountName = getCell(row, "account");
    const accountId = accountName
      ? getAccountId(accountName)
      : options.accountId;
    const toAccountName = getCell(row, "toAccount");
    const shared = { amountInPaise: amount.paise, date, accountId };

    if (isTransfer) {
      const toAccountId = getAccountId(toAccountName);
      if (!accountId || !toAccountId || accountId === toAccountId)
        return "Moved money needs two of your accounts";
      const isOpen = (id: string) =>
        accounts.some((account) => account.id === id && isActive(account));
      if (!isOpen(accountId) || !isOpen(toAccountId))
        return "One of its accounts is hidden";
      return {
        ...shared,
        type: "transfer",
        month: getMonth(date),
        note,
        accountId,
        toAccountId,
      };
    }

    if (getIsIncome()) {
      const source = Object.keys(incomeSources).find(
        (source) =>
          toKey(incomeSources[source as IncomeSource].label) ===
          toKey(categoryName),
      ) as IncomeSource | undefined;
      return {
        ...shared,
        type: "income",
        source: source ?? "other",
        // Keeps what the file said, such as "Dividend".
        note: source || note ? note : categoryName.slice(0, maxNoteLength),
        month: getIncomeMonth(date, source ?? "other", getCell(row, "month")),
      };
    }

    const category = getCategory(categoryName, savedWords.includes(type));
    if (refundWords.includes(type)) {
      const refundFor = getCell(row, "refundFor");
      if (!refundFor) return "It doesn't say which expense it's a refund for";
      return {
        ...shared,
        type: "refund",
        month: getMonth(date),
        note,
        categoryId: category.id,
        refundFor,
      };
    }

    const method = findByName(paymentMethods, getCell(row, "paidWith"));
    const goal =
      category.type === "savings"
        ? findByName(goals, getCell(row, "goal"))
        : undefined;
    const toAccountId =
      category.type === "savings" ? getAccountId(toAccountName) : null;
    return {
      ...shared,
      type: "expense",
      month: getMonth(date),
      note,
      categoryId: category.id,
      paymentMethodId: method?.id ?? options.paymentMethodId,
      goalId: goal?.id ?? null,
      toAccountId: toAccountId === accountId ? null : toAccountId,
    };
  }

  for (const row of rows) {
    const result = readRow(row);
    if (typeof result === "string")
      problems.push({
        row: row.filter(Boolean).slice(0, 4).join(" · ").slice(0, 80),
        reason: result,
      });
    else if (result.type === "refund") refunds.push(result);
    else transactions.push(result);
  }

  return {
    transactions,
    refunds,
    problems,
    unknownCategories: [...unknownCategories.values()],
    unknownAccounts: [...unknownAccounts],
  };
}

// The same file can be added twice without counting twice. Two equal rows are two
// transactions, unless both are already there.
export function removeDuplicates<Item extends FormDetails | ReadRefund>(
  transactions: Item[],
  existing: Transaction[],
) {
  type Keyed = Pick<
    TransactionDetails,
    "type" | "date" | "amountInPaise" | "note"
  >;
  const getKey = ({ type, date, amountInPaise, note }: Keyed) =>
    [type, date, amountInPaise, toKey(note)].join("|");

  const counts = new Map<string, number>();
  for (const transaction of existing) {
    const key = getKey(transaction);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return transactions.filter((transaction) => {
    const key = getKey(transaction);
    const count = counts.get(key) ?? 0;
    if (count > 0) counts.set(key, count - 1);
    return count === 0;
  });
}

export type MatchedRefund = {
  refund: ReadRefund;
  // New ones from the same file don't have an id yet.
  expense: ExpenseDetails | Expense;
};

// Finds the expense of each refund, among the new ones and what's there already.
export function matchRefunds(
  refunds: ReadRefund[],
  transactions: (TransactionDetails | Transaction)[],
) {
  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .map((expense) => ({
      expense,
      label: toKey(getExpenseLabel(expense)),
      left:
        expense.amountInPaise -
        ("refundedInPaise" in expense ? expense.refundedInPaise : 0),
    }));

  const matched: MatchedRefund[] = [];
  for (const refund of refunds) {
    const possible = expenses.filter(
      ({ expense, label, left }) =>
        label === toKey(refund.refundFor) &&
        left >= refund.amountInPaise &&
        expense.date <= refund.date,
    );
    const found =
      possible.find(
        ({ expense }) => expense.categoryId === refund.categoryId,
      ) ?? possible.at(0);
    if (!found) continue;
    found.left -= refund.amountInPaise;
    matched.push({ refund, expense: found.expense });
  }
  return matched;
}
