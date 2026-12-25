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

export type IncomeSource = keyof typeof incomeSources;

type SharedDetails = {
  amountInPaise: number;
  date: string;
  // The month it counts in. A salary paid late in a month can be for the next one.
  month: string;
  note: string;
};

export type ExpenseDetails = SharedDetails & {
  type: "expense";
  categoryId: string;
  paymentMethodId: string;
  goalId: string | null;
};

type IncomeDetails = SharedDetails & { type: "income"; source: IncomeSource };

export type TransactionDetails = ExpenseDetails | IncomeDetails;

export type Transaction = TransactionDetails & {
  id: string;
  createdAt: Timestamp;
};

export type PaymentMethod = { id: string; name: string; order: number };

// Money put away is an expense in a savings category.
export type TransactionKind = "spent" | "saved" | "received";

export function getTransactionTitle(
  transaction: TransactionDetails,
  categories: Category[],
) {
  if (transaction.type === "income")
    return incomeSources[transaction.source].label;
  const category = categories.find(({ id }) => id === transaction.categoryId);
  return category?.name ?? "Unknown category";
}

export function isSameTransaction(
  a: TransactionDetails,
  b: TransactionDetails,
) {
  const getReason = (details: TransactionDetails) =>
    details.type === "income" ? details.source : details.categoryId;
  return (
    a.type === b.type &&
    a.amountInPaise === b.amountInPaise &&
    a.date === b.date &&
    a.note === b.note &&
    getReason(a) === getReason(b)
  );
}
