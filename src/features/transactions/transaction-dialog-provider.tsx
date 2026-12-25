import { useState, type ReactNode } from "react";
import { Amount } from "@/components/ui/amount";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { RefundsDialog } from "@/features/refunds/refunds-dialog";
import { TransactionForm } from "@/features/transactions/transaction-form";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { closeDialog } from "@/hooks/use-modal";
import {
  TransactionDialogContext,
  type NewTransaction,
} from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { hasOpenAccounts } from "@/lib/accounts";
import { formatDate } from "@/lib/dates";
import {
  getTransactionTitle,
  type Refund,
  type Transaction,
} from "@/lib/transactions";

type OpenForm = {
  transaction?: Exclude<Transaction, Refund>;
  start?: NewTransaction;
};

type OpenRefunds = { expenseId: string; refundId?: string };

export function TransactionDialogProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { categories, accounts } = useUserData();
  const { removeTransaction } = useTransactionActions();
  const [form, setForm] = useState<OpenForm>();
  const [refunds, setRefunds] = useState<OpenRefunds>();
  const [deleting, setDeleting] = useState<Transaction>();
  const hasRefunds =
    deleting?.type === "expense" && deleting.refundedInPaise > 0;

  function openEdit(transaction: Transaction) {
    if (transaction.type === "refund")
      setRefunds({ expenseId: transaction.refundOf, refundId: transaction.id });
    else setForm({ transaction });
  }

  return (
    <TransactionDialogContext
      value={{
        openNew: (start) => setForm({ start }),
        openEdit,
        openRefunds: (expenseId) => setRefunds({ expenseId }),
        confirmDelete: setDeleting,
      }}
    >
      {children}
      {form && (
        <Dialog
          title={
            form.transaction
              ? "Edit transaction"
              : (form.start?.title ?? "Add transaction")
          }
          onClose={() => setForm(undefined)}
        >
          <TransactionForm {...form} onDelete={setDeleting} />
        </Dialog>
      )}
      {refunds && (
        <RefundsDialog {...refunds} onClose={() => setRefunds(undefined)} />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this transaction?"
          confirmLabel="Delete"
          cancelLabel="Keep it"
          isDestructive
          onClose={() => setDeleting(undefined)}
          onConfirm={() => {
            void removeTransaction(deleting);
            closeDialog(document.querySelector("dialog[open]"));
          }}
        >
          {getTransactionTitle(deleting, categories)},{" "}
          <Amount paise={deleting.amountInPaise} exact /> on{" "}
          {formatDate(deleting.date)}.{" "}
          {hasRefunds && "Its refunds are deleted too. "}
          {hasOpenAccounts(deleting, accounts)
            ? "You can undo this right after."
            : "You can't undo this, because one of its accounts is hidden."}
        </ConfirmDialog>
      )}
    </TransactionDialogContext>
  );
}
