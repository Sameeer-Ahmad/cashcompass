import { useState, type ReactNode } from "react";
import { Amount } from "@/components/ui/amount";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { TransactionForm } from "@/features/transactions/transaction-form";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { closeDialog } from "@/hooks/use-modal";
import {
  TransactionDialogContext,
  type NewTransaction,
} from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { formatDate } from "@/lib/dates";
import { getTransactionTitle, type Transaction } from "@/lib/transactions";

type OpenForm = { transaction?: Transaction; start?: NewTransaction };

export function TransactionDialogProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { categories } = useUserData();
  const { removeTransaction } = useTransactionActions();
  const [form, setForm] = useState<OpenForm>();
  const [deleting, setDeleting] = useState<Transaction>();

  function getTitle() {
    if (!form?.transaction) return "Add transaction";
    return form.transaction.type === "income" ? "Edit income" : "Edit expense";
  }

  return (
    <TransactionDialogContext
      value={{
        openNew: (start) => setForm({ start }),
        openEdit: (transaction) => setForm({ transaction }),
        confirmDelete: setDeleting,
      }}
    >
      {children}
      {form && (
        <Dialog title={getTitle()} onClose={() => setForm(undefined)}>
          <TransactionForm {...form} onDelete={setDeleting} />
        </Dialog>
      )}
      {deleting && (
        <ConfirmDialog
          title={
            deleting.type === "income"
              ? "Delete this income?"
              : "Delete this expense?"
          }
          confirmLabel="Delete"
          cancelLabel="Keep it"
          isDestructive
          onClose={() => setDeleting(undefined)}
          onConfirm={() => {
            removeTransaction(deleting);
            closeDialog(document.querySelector("dialog form"));
          }}
        >
          {getTransactionTitle(deleting, categories)},{" "}
          <Amount paise={deleting.amountInPaise} exact /> on{" "}
          {formatDate(deleting.date)}. You can undo this right after.
        </ConfirmDialog>
      )}
    </TransactionDialogContext>
  );
}
