import { Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { AccountPicker } from "@/components/account-picker";
import { DateField } from "@/components/date-picker";
import { TransactionBadge } from "@/components/transactions/transaction-badge";
import { Amount } from "@/components/ui/amount";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { useRefunds } from "@/features/refunds/use-refunds";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { useAmounts } from "@/hooks/use-amounts";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { isActive } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { formatDate, formatMonth, getMonth, getToday } from "@/lib/dates";
import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import {
  getTransactionTitle,
  maxNoteLength,
  type Expense,
  type Refund,
} from "@/lib/transactions";

type RefundsDialogProps = {
  expenseId: string;
  refundId?: string;
  onClose: () => void;
};

export function RefundsDialog({
  expenseId,
  refundId,
  onClose,
}: RefundsDialogProps) {
  const details = useRefunds(expenseId);
  const [editingId, setEditingId] = useState(refundId);

  function renderContent() {
    if (details.status === "error")
      return (
        <p className="p-6 text-muted">
          We couldn't find the expense this belongs to.
        </p>
      );
    if (details.status === "loading")
      return (
        <output className="p-6">
          <span className="sr-only">Loading the refunds</span>
          <Skeleton className="h-60" />
        </output>
      );

    const { expense, refunds } = details;
    const editing = refunds.find(({ id }) => id === editingId);
    const overview = (
      <>
        <Overview expense={expense} />
        {refunds.length > 0 && (
          <RefundList
            refunds={refunds}
            editingId={editing?.id}
            onEdit={setEditingId}
          />
        )}
      </>
    );
    if (!editing && expense.refundedInPaise >= expense.amountInPaise)
      return (
        <div className="grid min-h-0 gap-5 overflow-y-auto p-4 md:p-6">
          {overview}
        </div>
      );
    return (
      <RefundForm key={editing?.id} expense={expense} refund={editing}>
        {overview}
      </RefundForm>
    );
  }

  return (
    <Dialog title="Refunds" onClose={onClose}>
      {renderContent()}
    </Dialog>
  );
}

function Overview({ expense }: { expense: Expense }) {
  const { categories } = useUserData();
  const { amountInPaise, refundedInPaise, date, note } = expense;
  const left = amountInPaise - refundedInPaise;

  return (
    <div className="grid gap-3 tabular-nums">
      <div className="flex items-center gap-3">
        <TransactionBadge transaction={expense} />
        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere font-medium">
            {getTransactionTitle(expense, categories)}
          </p>
          <p className="wrap-anywhere text-sm text-muted">
            {[`Paid on ${formatDate(date)}`, note].filter(Boolean).join(" · ")}
          </p>
        </div>
        <p className="font-semibold">
          <Amount paise={amountInPaise} exact />
        </p>
      </div>
      <ProgressBar
        fraction={refundedInPaise / amountInPaise}
        className="bg-success"
      />
      <p className="flex justify-between gap-4 text-sm text-muted">
        {left === 0 ? (
          "Fully refunded"
        ) : (
          <>
            <span>
              <Amount paise={refundedInPaise} exact /> refunded
            </span>
            <span>
              <Amount paise={left} exact /> left
            </span>
          </>
        )}
      </p>
    </div>
  );
}

function RefundList({
  refunds,
  editingId,
  onEdit,
}: {
  refunds: Refund[];
  editingId?: string;
  onEdit: (id: string) => void;
}) {
  const { accounts } = useUserData();
  const { confirmDelete } = useTransactionDialog();

  return (
    <ul className="divide-y divide-border border-y border-border tabular-nums">
      {refunds.map((refund) => {
        const { id, date, note, accountId, amountInPaise } = refund;
        const account = accounts.find((account) => account.id === accountId);
        return (
          <li key={id} className="flex min-h-14 items-center gap-1 py-1">
            <p className="min-w-0 flex-1">
              <span
                className={cn("block", id === editingId && "font-semibold")}
              >
                {formatDate(date)}
              </span>
              <span className="block wrap-anywhere text-sm text-muted empty:hidden">
                {[account?.name, note].filter(Boolean).join(" · ")}
              </span>
            </p>
            <p className="pr-2 font-semibold text-success">
              +<Amount paise={amountInPaise} exact />
            </p>
            <IconButton
              label={`Edit the refund from ${formatDate(date)}`}
              icon={Pencil}
              onClick={() => onEdit(id)}
            />
            <IconButton
              label={`Delete the refund from ${formatDate(date)}`}
              icon={Trash2}
              onClick={() => confirmDelete(refund)}
            />
          </li>
        );
      })}
    </ul>
  );
}

type Errors = { amount?: string; date?: string };

function RefundForm({
  expense,
  refund,
  children,
}: {
  expense: Expense;
  refund?: Refund;
  children: ReactNode;
}) {
  const { profile, accounts } = useUserData();
  const { saveRefund } = useTransactionActions();
  const { isHidden, formatExactAmount } = useAmounts();
  const highest =
    expense.amountInPaise -
    expense.refundedInPaise +
    (refund?.amountInPaise ?? 0);
  // Most refunds are for everything.
  const [amount, setAmount] = useState(
    paiseToText(refund?.amountInPaise ?? highest),
  );
  const [date, setDate] = useState(refund?.date ?? getToday());
  const usableAccounts = accounts.filter(
    (account) => isActive(account) || account.id === refund?.accountId,
  );
  const [pickedAccountId, setPickedAccountId] = useState(
    refund ? refund.accountId : expense.accountId,
  );
  const [note, setNote] = useState(refund?.note ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useFocusFirstError(errors);
  const accountId =
    usableAccounts.find(({ id }) => id === pickedAccountId)?.id ?? null;
  const amountInPaise = rupeesToPaise(amount);

  function getErrors(): Errors {
    const isTooHigh = (amountInPaise ?? 0) > highest;
    return {
      amount:
        getAmountError(amount) ??
        (isTooHigh
          ? `It can't be more than what's left, ${formatExactAmount(highest)}.`
          : undefined),
      date:
        date < expense.date
          ? `You paid on ${formatDate(expense.date)}, so it can't be earlier.`
          : undefined,
    };
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = getErrors();
    setErrors(found);
    if (found.amount || found.date || !amountInPaise) return;

    saveRefund(
      {
        type: "refund",
        refundOf: expense.id,
        categoryId: expense.categoryId,
        amountInPaise,
        date,
        month: getMonth(date),
        note: note.trim(),
        accountId,
      },
      refund,
    );
    closeDialog(event.currentTarget);
  }

  return (
    <DialogForm
      ref={formRef}
      onSubmit={handleSubmit}
      footer={
        <>
          <CancelButton />
          <Button type="submit" className="tabular-nums">
            {refund && "Save changes"}
            {!refund &&
              (amountInPaise && !isHidden
                ? `Refund ${formatExactAmount(amountInPaise)}`
                : "Add refund")}
          </Button>
        </>
      }
    >
      {children}
      <div className="grid items-start gap-x-3 gap-y-5 min-[25rem]:grid-cols-2">
        <AmountField
          label="How much came back?"
          value={amount}
          onValueChange={setAmount}
          error={errors.amount}
        />
        <DateField
          label="When?"
          value={date}
          weekStart={profile.weekStart}
          onChange={setDate}
          error={errors.date}
        />
      </div>
      {getMonth(date) !== getMonth(expense.date) && (
        <p className="text-sm text-muted">
          This lowers what you spent in {formatMonth(getMonth(date))}.{" "}
          {formatMonth(getMonth(expense.date))} stays as it was.
        </p>
      )}
      {usableAccounts.length > 0 && (
        <AccountPicker
          label="Into which account?"
          name="refund-account"
          noneLabel="No account"
          accounts={usableAccounts}
          value={accountId}
          date={date}
          onChange={setPickedAccountId}
        />
      )}
      <TextField
        label="Note (optional)"
        autoComplete="off"
        maxLength={maxNoteLength}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </DialogForm>
  );
}
