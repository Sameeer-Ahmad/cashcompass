import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DialogForm } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { CategoryPicker } from "@/features/transactions/category-picker";
import { DayChoice } from "@/features/transactions/day-choice";
import { GoalPicker } from "@/features/transactions/goal-picker";
import {
  readLastPaymentMethod,
  saveLastPaymentMethod,
} from "@/features/transactions/last-payment-method";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { useAmounts } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useToast, type Toast } from "@/hooks/use-toast";
import type { NewTransaction } from "@/hooks/use-transaction-dialog";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { cardBillCategoryId } from "@/lib/categories";
import {
  addDays,
  addMonths,
  formatMonthName,
  getDayOfMonth,
  getMonth,
  getToday,
} from "@/lib/dates";
import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import { getLatestPayday, getSalaryMonth, lateSalaryDay } from "@/lib/payday";
import {
  incomeSources,
  isSameTransaction,
  type IncomeSource,
  type Transaction,
  type TransactionDetails,
  type TransactionKind,
} from "@/lib/transactions";

const kinds = {
  spent: {
    label: "Spent",
    dateLabel: "When did you pay?",
    categoryLabel: "What was it for?",
  },
  saved: {
    label: "Saved",
    dateLabel: "When did you save it?",
    categoryLabel: "Where did you save it?",
  },
  received: {
    label: "Received",
    dateLabel: "When did you get it?",
    categoryLabel: "",
  },
};

// firestore.rules checks the same limit.
const maxNoteLength = 200;

type Values = {
  kind: TransactionKind;
  amount: string;
  date: string;
  month: string;
  source: IncomeSource;
  categoryId: string;
  paymentMethodId: string;
  goalId: string | null;
  note: string;
};

// Asked before saving something that may be counted twice.
const warnings = {
  billPaid: {
    title: "This bill is already paid",
    text: "There's already a payment for that month, so this one would count as extra spending.",
  },
  repeat: {
    title: "You already added this",
    text: "There's one with the same amount, date and note.",
  },
  cardBill: {
    title: "This may count twice",
    text: "If you already added the things you bought with this card, paying the bill counts them again.",
  },
};

type Errors = { amount?: string; category?: string };

type TransactionFormProps = {
  transaction?: Transaction;
  start?: NewTransaction;
  onDelete: (transaction: Transaction) => void;
};

export function TransactionForm({
  transaction,
  start = {},
  onDelete,
}: TransactionFormProps) {
  const { uid } = useUser();
  const { profile, categories, paymentMethods, billPayments } = useUserData();
  const { payday, cardMode, weekStart } = profile;
  const { addTransaction, changeTransaction } = useTransactionActions();
  const { isHidden, formatExactAmount } = useAmounts();
  const showToast = useToast();
  const today = getToday();

  const thisMonth = getMonth(today);
  const recent = useTransactions({
    from: addMonths(thisMonth, -1),
    to: addMonths(thisMonth, 1),
  });

  const [billLink, setBillLink] = useState(start.billLink);
  const isBillPaid = billPayments.some(
    ({ billId, billMonth }) =>
      billId === billLink?.billId && billMonth === billLink.billMonth,
  );

  const available = categories.filter(
    ({ id, isArchived }) =>
      !isArchived ||
      (transaction?.type === "expense" && transaction.categoryId === id),
  );
  const savingsCategories = available.filter(({ type }) => type === "savings");

  function getFirstCategoryId(kind: TransactionKind) {
    return kind === "saved" ? (savingsCategories[0]?.id ?? "") : "";
  }

  const [values, setValues] = useState((): Values => {
    const { kind = "spent", amountInPaise, date = today } = start;
    const lastMethodId = readLastPaymentMethod(uid);
    const lastMethod = paymentMethods.find(({ id }) => id === lastMethodId);
    const newValues: Values = {
      kind,
      amount: amountInPaise ? paiseToText(amountInPaise) : "",
      date,
      month: start.month ?? getSalaryMonth(date, payday),
      source: "salary",
      categoryId: start.categoryId ?? getFirstCategoryId(kind),
      paymentMethodId: (lastMethod ?? paymentMethods[0]).id,
      goalId: start.goalId ?? null,
      note: start.note ?? "",
    };
    if (!transaction) return newValues;

    return {
      ...newValues,
      ...transaction,
      kind: transaction.type === "income" ? "received" : "spent",
      amount: paiseToText(transaction.amountInPaise),
    };
  });
  const [errors, setErrors] = useState<Errors>({});
  const [lastAdded, setLastAdded] = useState<Toast>();
  const [warning, setWarning] = useState<{
    type: keyof typeof warnings;
    details: TransactionDetails;
    addAnother: boolean;
  }>();
  const formRef = useFocusFirstError(errors);
  const amountRef = useRef<HTMLInputElement>(null);

  // On a phone the keyboard would cover the form before they have seen it. A
  // filled-in amount stays unfocused, because focus shows it when it's hidden.
  const hasAmount = Boolean(transaction ?? start.amountInPaise);
  useEffect(() => {
    if (!hasAmount && matchMedia("(pointer: fine)").matches)
      amountRef.current?.focus();
  }, [hasAmount]);

  const isIncome = values.kind === "received";
  const isLateSalary =
    isIncome &&
    values.source === "salary" &&
    getDayOfMonth(values.date) >= lateSalaryDay;
  const ownMonth = getMonth(values.date);
  const salaryMonths = [ownMonth, addMonths(ownMonth, 1)];
  const month =
    isLateSalary && salaryMonths.includes(values.month)
      ? values.month
      : ownMonth;

  const isSaving = savingsCategories.some(({ id }) => id === values.categoryId);
  const shortcutDate = isIncome
    ? getLatestPayday(today, payday)
    : addDays(today, -1);
  const amountInPaise = rupeesToPaise(values.amount);

  function change(newValues: Partial<Values>) {
    setValues((values) => ({ ...values, ...newValues }));
  }

  function changeDate(date: string) {
    if (transaction) change({ date });
    else change({ date, month: getSalaryMonth(date, payday) });
  }

  function getDetails(amountInPaise: number): TransactionDetails {
    const { date, source, categoryId, paymentMethodId } = values;
    // Money that isn't put away can't fill a goal.
    const goalId = isSaving ? values.goalId : null;
    const shared = { amountInPaise, date, month, note: values.note.trim() };
    return isIncome
      ? { ...shared, type: "income", source }
      : { ...shared, type: "expense", categoryId, paymentMethodId, goalId };
  }

  function getWarning(details: TransactionDetails) {
    if (isBillPaid && !isIncome) return "billPaid";

    const isRepeat =
      !transaction &&
      recent.status === "ready" &&
      recent.transactions.some((other) => isSameTransaction(other, details));
    if (isRepeat) return "repeat";

    const isCardBill = (item?: TransactionDetails) =>
      item?.type === "expense" && item.categoryId === cardBillCategoryId;
    if (
      cardMode === "purchases" &&
      isCardBill(details) &&
      !isCardBill(transaction)
    )
      return "cardBill";
  }

  function submit(addAnother: boolean) {
    const found: Errors = {
      amount: getAmountError(values.amount),
      category: isIncome || values.categoryId ? undefined : "Pick a category.",
    };
    setErrors(found);
    if (found.amount || found.category || !amountInPaise) return;

    const details = getDetails(amountInPaise);
    const type = getWarning(details);
    if (type) setWarning({ type, details, addAnother });
    else save(details, addAnother);
  }

  function save(details: TransactionDetails, addAnother: boolean) {
    if (details.type === "expense")
      saveLastPaymentMethod(uid, details.paymentMethodId);

    if (transaction) {
      changeTransaction(transaction, details);
      closeDialog(formRef.current);
      return;
    }

    const paysBill = details.type === "expense" && !isBillPaid;
    const added = addTransaction(details, paysBill ? billLink : undefined);
    if (!addAnother) {
      showToast(added);
      closeDialog(formRef.current);
      return;
    }

    setLastAdded(added);
    setBillLink(undefined);
    change({
      amount: "",
      note: "",
      categoryId: values.kind === "saved" ? values.categoryId : "",
    });
    amountRef.current?.focus();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(false);
  }

  function getCategoryChoices() {
    if (values.kind === "saved") return savingsCategories;
    if (transaction) return available;
    return available.filter(({ type }) => type !== "savings");
  }

  return (
    <>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            {transaction ? (
              <Button
                variant="secondary"
                className="text-danger"
                onClick={() => onDelete(transaction)}
              >
                Delete
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => submit(true)}
                className="px-2"
              >
                Save and add another
              </Button>
            )}
            <Button type="submit" className="tabular-nums">
              {transaction && "Save changes"}
              {!transaction &&
                (amountInPaise && !isHidden
                  ? `Save ${formatExactAmount(amountInPaise)}`
                  : "Save")}
            </Button>
          </>
        }
      >
        <output className="empty:hidden">
          {lastAdded && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-success bg-success/10 pl-3 text-sm">
              <p className="min-w-0 py-2 wrap-anywhere">
                {lastAdded.message}
                {lastAdded.description && ` · ${lastAdded.description}`}
              </p>
              <Button
                variant="link"
                onClick={() => {
                  lastAdded.action?.onSelect();
                  setLastAdded(undefined);
                }}
              >
                Undo
              </Button>
            </div>
          )}
        </output>

        {!transaction && (
          <ChoiceGroup
            label="What are you adding?"
            hideLabel
            className="grid grid-cols-3"
          >
            {Object.entries(kinds).map(([kind, { label }]) => (
              <Choice
                key={kind}
                name="kind"
                checked={kind === values.kind}
                onChange={() => {
                  const newKind = kind as TransactionKind;
                  change({
                    kind: newKind,
                    categoryId: getFirstCategoryId(newKind),
                    goalId: null,
                  });
                  setErrors({});
                }}
              >
                {label}
              </Choice>
            ))}
          </ChoiceGroup>
        )}

        <AmountField
          ref={amountRef}
          label="Amount"
          value={values.amount}
          onValueChange={(amount) => change({ amount })}
          enterKeyHint="done"
          error={errors.amount}
          className="min-h-14 text-2xl font-semibold"
        />

        <DayChoice
          label={kinds[values.kind].dateLabel}
          value={values.date}
          shortcut={shortcutDate}
          weekStart={weekStart}
          onChange={changeDate}
        />

        {isLateSalary && (
          <ChoiceGroup
            label="Which month is it for?"
            hint="Pick the month you'll spend it in."
            className="grid grid-cols-2"
          >
            {salaryMonths.map((option) => (
              <Choice
                key={option}
                name="month"
                checked={option === month}
                onChange={() => change({ month: option })}
              >
                {formatMonthName(option)}
              </Choice>
            ))}
          </ChoiceGroup>
        )}

        {isIncome ? (
          <ChoiceGroup label="Where is it from?" className="grid grid-cols-3">
            {Object.entries(incomeSources).map(([source, { label, icon }]) => (
              <Choice
                key={source}
                name="source"
                checked={source === values.source}
                onChange={() => change({ source: source as IncomeSource })}
                className="flex-col gap-1.5 py-2.5"
              >
                <CategoryIcon name={icon} />
                {label}
              </Choice>
            ))}
          </ChoiceGroup>
        ) : (
          <>
            {recent.status === "loading" ? (
              <Skeleton className="h-48" />
            ) : (
              <CategoryPicker
                key={values.kind}
                label={kinds[values.kind].categoryLabel}
                categories={getCategoryChoices()}
                recentTransactions={
                  recent.status === "ready" ? recent.transactions : []
                }
                value={values.categoryId}
                error={errors.category}
                onChange={(categoryId) => change({ categoryId })}
              />
            )}
            {isSaving && (
              <GoalPicker
                value={values.goalId}
                onChange={(goal) =>
                  change({
                    goalId: goal?.id ?? null,
                    categoryId:
                      savingsCategories.find(
                        ({ id }) => id === goal?.categoryId,
                      )?.id ?? values.categoryId,
                  })
                }
              />
            )}
            <ChoiceGroup label="Paid with">
              {paymentMethods.map(({ id, name }) => (
                <Choice
                  key={id}
                  name="payment-method"
                  checked={id === values.paymentMethodId}
                  onChange={() => change({ paymentMethodId: id })}
                >
                  {name}
                </Choice>
              ))}
            </ChoiceGroup>
          </>
        )}

        <TextField
          label="Note (optional)"
          autoComplete="off"
          maxLength={maxNoteLength}
          value={values.note}
          onChange={(event) => change({ note: event.target.value })}
        />
      </DialogForm>

      {warning && (
        <ConfirmDialog
          title={warnings[warning.type].title}
          confirmLabel="Add anyway"
          cancelLabel="Go back"
          onClose={() => setWarning(undefined)}
          onConfirm={() => {
            save(warning.details, warning.addAnother);
          }}
        >
          {warnings[warning.type].text}
        </ConfirmDialog>
      )}
    </>
  );
}
