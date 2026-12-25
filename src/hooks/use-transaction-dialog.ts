import { createContext, useContext } from "react";
import type { TransactionLink } from "@/lib/transaction-links";
import type {
  IncomeSource,
  Transaction,
  TransactionKind,
} from "@/lib/transactions";

export type NewTransaction = {
  kind?: TransactionKind;
  amountInPaise?: number;
  date?: string;
  // The month a salary is for.
  month?: string;
  source?: IncomeSource;
  categoryId?: string;
  paymentMethodId?: string;
  goalId?: string | null;
  // null is no account. Without it, the form starts with the usual one.
  accountId?: string | null;
  toAccountId?: string | null;
  note?: string;
  link?: TransactionLink;
  // For a scheduled transaction, so only its details can change.
  title?: string;
};

type TransactionDialog = {
  openNew: (start?: NewTransaction) => void;
  openEdit: (transaction: Transaction) => void;
  openRefunds: (expenseId: string) => void;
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
