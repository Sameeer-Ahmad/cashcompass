import type { Timestamp } from "firebase/firestore";
import type { Category } from "@/lib/categories";

export const incomeSources = {
  salary: { label: "Salary", icon: "briefcase" },
  bonus: { label: "Bonus", icon: "party-popper" },
  freelance: { label: "Freelance", icon: "laptop" },
  refund: { label: "Refund", icon: "undo" },
  interest: { label: "Interest", icon: "percent" },
  other: { label: "Other", icon: "coins" },
};

// firestore.rules checks the same limit.
export const maxNoteLength = 200;

export type IncomeSource = keyof typeof incomeSources;

type SharedDetails = {
  amountInPaise: number;
  date: string;
  // The month it counts in. A salary paid late in a month can be for the next one.
  month: string;
  note: string;
  // Where the money came from, or where it went for income.
  accountId: string | null;
};

export type ExpenseDetails = SharedDetails & {
  type: "expense";
  categoryId: string;
  paymentMethodId: string;
  goalId: string | null;
  // Set when savings went into another of their accounts, so they still have it.
  toAccountId: string | null;
};

type IncomeDetails = SharedDetails & { type: "income"; source: IncomeSource };

// Money moved between their own accounts, so it's neither spent nor received.
type TransferDetails = SharedDetails & {
  type: "transfer";
  accountId: string;
  toAccountId: string;
};

export type TransactionDetails =
  ExpenseDetails | IncomeDetails | TransferDetails;

export type Transaction = TransactionDetails & {
  id: string;
  createdAt: Timestamp;
};

// Transactions from before accounts existed don't have the account fields.
export function readTransaction<Item extends Transaction>(item: Item): Item {
  if (item.type === "transfer") return item;
  const accountId = item.accountId ?? null;
  return item.type === "expense"
    ? { ...item, accountId, toAccountId: item.toAccountId ?? null }
    : { ...item, accountId };
}

export type PaymentMethod = { id: string; name: string; order: number };

// Money put away is an expense in a savings category.
export type TransactionKind = "spent" | "saved" | "received" | "transfer";

export function getTransactionTitle(
  transaction: TransactionDetails,
  categories: Category[],
) {
  if (transaction.type === "income")
    return incomeSources[transaction.source].label;
  if (transaction.type === "transfer") return "Moved money";
  const category = categories.find(({ id }) => id === transaction.categoryId);
  return category?.name ?? "Unknown category";
}

// Money put away is still theirs, so it isn't shown as a loss.
export function getSign(
  details: { type: TransactionDetails["type"]; categoryId?: string },
  categories: Category[],
) {
  if (details.type === "income") return "+";
  const category = categories.find(({ id }) => id === details.categoryId);
  return details.type === "transfer" || category?.type === "savings" ? "" : "−";
}

export function isSameTransaction(
  a: TransactionDetails,
  b: TransactionDetails,
) {
  const getReason = (details: TransactionDetails) => {
    if (details.type === "income") return details.source;
    return details.type === "expense"
      ? details.categoryId
      : `${details.accountId} ${details.toAccountId}`;
  };
  return (
    a.type === b.type &&
    a.amountInPaise === b.amountInPaise &&
    a.date === b.date &&
    a.note === b.note &&
    getReason(a) === getReason(b)
  );
}

export function getToAccountId(details: TransactionDetails) {
  return "toAccountId" in details ? details.toAccountId : null;
}

export function groupByDay(transactions: Transaction[]) {
  const days = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const day = days.get(transaction.date);
    if (day) day.push(transaction);
    else days.set(transaction.date, [transaction]);
  }
  return [...days];
}
