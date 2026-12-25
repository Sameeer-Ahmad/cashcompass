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
import { hasOpenAccounts } from "@/lib/accounts";
import { formatDate } from "@/lib/dates";
import { getTransactionTitle, type Transaction } from "@/lib/transactions";

type OpenForm = { transaction?: Transaction; start?: NewTransaction };

export function TransactionDialogProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { categories, accounts } = useUserData();
  const { removeTransaction } = useTransactionActions();
  const [form, setForm] = useState<OpenForm>();
  const [deleting, setDeleting] = useState<Transaction>();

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
      {deleting && (
        <ConfirmDialog
          title="Delete this transaction?"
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
          {formatDate(deleting.date)}.{" "}
          {hasOpenAccounts(deleting, accounts)
            ? "You can undo this right after."
            : "You can't undo this, because one of its accounts is hidden."}
        </ConfirmDialog>
      )}
    </TransactionDialogContext>
  );
}
