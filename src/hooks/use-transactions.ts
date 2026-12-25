import { useList, type Range } from "@/hooks/use-list";
import type { Deposit } from "@/lib/goals";
import { readTransaction, type Transaction } from "@/lib/transactions";

type TransactionList =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; transactions: Transaction[] };

function byNewest(a: Transaction, b: Transaction) {
  return (
    b.date.localeCompare(a.date) ||
    b.createdAt.toMillis() - a.createdAt.toMillis()
  );
}

// Everything that counts in these months, newest first.
export function useTransactions(months: Range | null): TransactionList {
  const list = useList<Transaction>("transactions", "month", months);
  if (list.status !== "ready") return list;
  return {
    status: "ready",
    transactions: list.items.map(readTransaction).toSorted(byNewest),
  };
}

// Ids are letters and numbers, so this range has every goal.
const allGoals = { from: "0", to: "~" };

export function useDeposits() {
  const list = useList<Deposit>("transactions", "goalId", allGoals);
  if (list.status !== "ready") return list;
  return { status: "ready" as const, items: list.items.map(readTransaction) };
}
