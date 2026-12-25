import { createContext, useContext } from "react";
import type { BillLink } from "@/lib/bill-payments";
import type { Transaction, TransactionKind } from "@/lib/transactions";

export type NewTransaction = {
  kind?: TransactionKind;
  amountInPaise?: number;
  date?: string;
  // The month a salary is for.
  month?: string;
  categoryId?: string;
  goalId?: string;
  accountId?: string;
  toAccountId?: string;
  billLink?: BillLink;
  note?: string;
};

type TransactionDialog = {
  openNew: (start?: NewTransaction) => void;
  openEdit: (transaction: Transaction) => void;
  confirmDelete: (transaction: Transaction) => void;
};

export const TransactionDialogContext = createContext<TransactionDialog | null>(
  null,
);

export function useTransactionDialog() {
  const context = useContext(TransactionDialogContext);
  if (!context)
    throw new Error(
      "useTransactionDialog must be used inside TransactionDialogProvider",
    );
  return context;
}
