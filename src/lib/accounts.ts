import { addDays, countDays, getFirstDay, getLastDay } from "@/lib/dates";
import {
  getToAccountId,
  type Transaction,
  type TransactionDetails,
} from "@/lib/transactions";

export type AccountType = "bank" | "cash" | "wallet" | "card";

export const accountTypes: Record<
  AccountType,
  { label: string; icon: string }
> = {
  bank: { label: "Bank account", icon: "bank" },
  cash: { label: "Cash", icon: "cash" },
  wallet: { label: "Wallet", icon: "wallet" },
  card: { label: "Credit card", icon: "card" },
};

export const accountTypeNames = Object.keys(accountTypes) as AccountType[];

export const accountColors = {
  green: {
    label: "Green",
    dotClass: "bg-brand",
    badgeClass: "bg-brand/15 text-brand",
  },
  blue: {
    label: "Blue",
    dotClass: "bg-chart-needs",
    badgeClass: "bg-chart-needs/15 text-chart-needs",
  },
  teal: {
    label: "Teal",
    dotClass: "bg-chart-bills",
    badgeClass: "bg-chart-bills/15 text-chart-bills",
  },
  purple: {
    label: "Purple",
    dotClass: "bg-chart-savings",
    badgeClass: "bg-chart-savings/15 text-chart-savings",
  },
  pink: {
    label: "Pink",
    dotClass: "bg-chart-wants",
    badgeClass: "bg-chart-wants/15 text-chart-wants",
  },
  amber: {
    label: "Amber",
    dotClass: "bg-chart-received",
    badgeClass: "bg-chart-received/15 text-chart-received",
  },
};

export type AccountColor = keyof typeof accountColors;

export type AccountDetails = {
  name: string;
  type: AccountType;
  // What was in it when openingDate started. What's owed on a card is a minus.
  openingBalanceInPaise: number;
  openingDate: string;
  color: AccountColor;
  description: string;
  archivedOn: string | null;
};

export type Account = AccountDetails & { id: string };

export function isActive({ archivedOn }: Account) {
  return archivedOn === null;
}

// firestore.rules doesn't let a transfer start using an archived account.
export function hasOpenAccounts(
  details: Pick<TransactionDetails, "type" | "accountId"> & {
    toAccountId?: string | null;
  },
  accounts: Account[],
) {
  if (details.type !== "transfer") return true;
  return [details.accountId, details.toAccountId].every((id) =>
    accounts.some((account) => account.id === id && isActive(account)),
  );
}

export function getTrackedCards(accounts: Account[]) {
  return accounts.filter(
    (account) => account.type === "card" && isActive(account),
  );
}

export function getBalanceChange(
  transaction: TransactionDetails,
  accountId: string,
) {
  const { amountInPaise } = transaction;
  let change = 0;
  if (transaction.accountId === accountId)
    change +=
      transaction.type === "income" || transaction.type === "refund"
        ? amountInPaise
        : -amountInPaise;
  if (getToAccountId(transaction) === accountId) change += amountInPaise;
  return change;
}

// Every balance in the app comes from here, so none of them is saved.
export function getBalance(
  { id, openingBalanceInPaise, openingDate }: Account,
  transactions: Transaction[],
  until: string,
) {
  return transactions
    .filter(({ date }) => date >= openingDate && date <= until)
    .reduce(
      (balance, transaction) => balance + getBalanceChange(transaction, id),
      openingBalanceInPaise,
    );
}

export function getAccountTotals(
  accounts: Account[],
  transactions: Transaction[],
  until: string,
) {
  let assets = 0;
  let owed = 0;
  for (const account of accounts) {
    const balance = getBalance(account, transactions, until);
    if (account.type === "card") owed -= balance;
    else assets += balance;
  }
  return { assets, owed, net: assets - owed };
}

const maxTrendPoints = 60;

// What was in these accounts through a period, starting with what they had
// before its first day. It starts later when one of the balances isn't known
// yet, because the total would be wrong. A hidden account only counts by itself.
export function getBalanceTrend(
  accounts: Account[],
  transactions: Transaction[],
  from: string,
  to: string,
) {
  const listOpen = (date: string) =>
    accounts.filter(
      ({ archivedOn }) =>
        accounts.length === 1 || archivedOn === null || archivedOn > date,
    );
  const start = listOpen(from)
    .map(({ openingDate }) => openingDate)
    .concat(from)
    .toSorted()
    .at(-1)!;
  if (accounts.length === 0 || start > to) return [];

  const step = Math.ceil(countDays(start, to) / maxTrendPoints);
  const dates: string[] = [];
  for (let date = to; date >= start; date = addDays(date, -step))
    dates.unshift(date);
  return [addDays(start, -1), ...dates].map((date) => ({
    date,
    ...getAccountTotals(listOpen(date), transactions, date),
  }));
}

// One month of an account, like a bank statement. undefined when the balance
// isn't known, or the month hasn't started.
export function getStatement(
  account: Account,
  transactions: Transaction[],
  month: string,
  today: string,
) {
  const { id, openingBalanceInPaise, openingDate } = account;
  const firstDay = getFirstDay(month);
  const lastDay = getLastDay(month);
  if (firstDay > today || lastDay < openingDate) return undefined;

  const from = firstDay > openingDate ? firstDay : openingDate;
  const until = lastDay < today ? lastDay : today;
  const changes = transactions
    .filter(({ date }) => date >= from && date <= until)
    .map((transaction) => getBalanceChange(transaction, id));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const start =
    from === openingDate
      ? openingBalanceInPaise
      : getBalance(account, transactions, addDays(from, -1));

  return {
    from,
    start,
    moneyIn: sum(changes.filter((change) => change > 0)),
    moneyOut: -sum(changes.filter((change) => change < 0)),
    end: start + sum(changes),
  };
}
