import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { AccountPicker } from "@/components/account-picker";
import { CategoryIcon } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CancelButton, DialogForm } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { CategoryPicker } from "@/features/transactions/category-picker";
import { DayChoice } from "@/features/transactions/day-choice";
import { GoalPicker } from "@/features/transactions/goal-picker";
import { readLastUsed, saveLastUsed } from "@/features/transactions/last-used";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { useAmounts } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useToast, type Toast } from "@/hooks/use-toast";
import {
  useTransactionDialog,
  type NewTransaction,
} from "@/hooks/use-transaction-dialog";
import { useList } from "@/hooks/use-list";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { getTrackedCards, isActive } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { cardBillCategoryId } from "@/lib/categories";
import {
  addDays,
  addMonths,
  formatDate,
  formatMonthName,
  getDayOfMonth,
  getMonth,
  getToday,
} from "@/lib/dates";
import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import { getLatestPayday, getSalaryMonth, lateSalaryDay } from "@/lib/payday";
import { isClosed } from "@/lib/schedules";
import {
  incomeSources,
  isSameTransaction,
  maxNoteLength,
  type IncomeSource,
  type Refund,
  type Transaction,
  type TransactionDetails,
  type TransactionKind,
} from "@/lib/transactions";

const kinds = {
  spent: {
    label: "Spent",
    dateLabel: "When did you pay?",
    categoryLabel: "What was it for?",
    accountLabel: "From which account?",
  },
  saved: {
    label: "Saved",
    dateLabel: "When did you save it?",
    categoryLabel: "Where did you save it?",
    accountLabel: "From which account?",
  },
  received: {
    label: "Received",
    dateLabel: "When did you get it?",
    categoryLabel: "",
    accountLabel: "Into which account?",
  },
  transfer: {
    label: "Moved",
    dateLabel: "When did you move it?",
    categoryLabel: "",
    accountLabel: "From",
  },
};

const editedKinds = {
  expense: "spent",
  income: "received",
  transfer: "transfer",
} as const;

type Values = {
  kind: TransactionKind;
  amount: string;
  date: string;
  month: string;
  source: IncomeSource;
  categoryId: string;
  paymentMethodId: string;
  goalId: string | null;
  accountId: string | null;
  toAccountId: string | null;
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
  trackedCard: {
    title: "This may count twice",
    text: "What you buy with a card in Bank & cash already counts. To pay that card back, go back and pick Moved instead.",
  },
};

type Errors = {
  amount?: string;
  date?: string;
  category?: string;
  account?: string;
  toAccount?: string;
};

type TransactionFormProps = {
  transaction?: Exclude<Transaction, Refund>;
  start?: NewTransaction;
  onDelete: (transaction: Transaction) => void;
};

function getAccountKey(kind: TransactionKind, paymentMethodId: string) {
  return kind === "received" || kind === "transfer"
    ? `account-${kind}`
    : `account-${paymentMethodId}`;
}

export function TransactionForm({
  transaction,
  start = {},
  onDelete,
}: TransactionFormProps) {
  const { uid } = useUser();
  const {
    profile,
    categories,
    paymentMethods,
    bills,
    billPayments,
    accounts,
    occurrences,
  } = useUserData();
  const { payday, cardMode, weekStart } = profile;
  const { addTransaction, changeTransaction } = useTransactionActions();
  const { openRefunds } = useTransactionDialog();
  const { isHidden, formatExactAmount } = useAmounts();
  const showToast = useToast();
  const today = getToday();

  const thisMonth = getMonth(today);
  const recent = useTransactions({
    from: addMonths(thisMonth, -1),
    to: addMonths(thisMonth, 1),
  });

  const refunded =
    transaction?.type === "expense" ? transaction.refundedInPaise : 0;
  const refunds = useList<Refund>(
    "transactions",
    "refundOf",
    transaction && refunded > 0
      ? { from: transaction.id, to: transaction.id }
      : null,
  );

  const [link, setLink] = useState(start.link);
  const scheduledDate = link && "scheduleId" in link ? link : undefined;
  const isBillPaid =
    link !== undefined &&
    "billId" in link &&
    billPayments.some(
      ({ billId, billMonth }) =>
        billId === link.billId && billMonth === link.billMonth,
    );

  const startCategoryId =
    transaction?.type === "expense" ? transaction.categoryId : start.categoryId;
  const available = categories.filter(
    ({ id, isArchived }) => !isArchived || id === startCategoryId,
  );
  const savingsCategories = available.filter(({ type }) => type === "savings");

  const usableAccounts = accounts.filter(
    (account) =>
      isActive(account) ||
      account.id === transaction?.accountId ||
      (transaction?.type !== "income" &&
        account.id === transaction?.toAccountId),
  );
  const ownAccounts = usableAccounts.filter(({ type }) => type !== "card");

  // Most people pay with one method from the same account each time.
  function getUsualAccountId(kind: TransactionKind, paymentMethodId: string) {
    const id = readLastUsed(getAccountKey(kind, paymentMethodId), uid);
    // Money can't move from the account it goes to, such as a card to pay back.
    return id === start.toAccountId ? null : id;
  }

  function getFirstCategoryId(kind: TransactionKind) {
    return kind === "saved" ? (savingsCategories[0]?.id ?? "") : "";
  }

  const [values, setValues] = useState((): Values => {
    const { kind = "spent", amountInPaise, date = today } = start;
    const lastMethodId =
      start.paymentMethodId ?? readLastUsed("payment-method", uid);
    const lastMethod = paymentMethods.find(({ id }) => id === lastMethodId);
    const paymentMethodId = (lastMethod ?? paymentMethods[0]).id;
    const newValues: Values = {
      kind,
      amount: amountInPaise ? paiseToText(amountInPaise) : "",
      date,
      month: start.month ?? getSalaryMonth(date, payday),
      source: start.source ?? "salary",
      categoryId: start.categoryId ?? getFirstCategoryId(kind),
      paymentMethodId,
      goalId: start.goalId ?? null,
      accountId:
        start.accountId === undefined
          ? getUsualAccountId(kind, paymentMethodId)
          : start.accountId,
      toAccountId: start.toAccountId ?? null,
      note: start.note ?? "",
    };
    if (!transaction) return newValues;

    return {
      ...newValues,
      ...transaction,
      kind: editedKinds[transaction.type],
      amount: paiseToText(transaction.amountInPaise),
    };
  });
  const [hasPickedAccount, setHasPickedAccount] = useState(
    Boolean(transaction) || start.accountId !== undefined,
  );
  const [errors, setErrors] = useState<Errors>({});
  const [lastAdded, setLastAdded] = useState<Toast>();
  const [warning, setWarning] = useState<{
    type: keyof typeof warnings;
    details: TransactionDetails;
    addAnother: boolean;
  }>();
  const formRef = useFocusFirstError(errors);
  const amountRef = useRef<HTMLInputElement>(null);

  const canTransfer = accounts.filter(isActive).length > 1;
  const kindsToOffer = (Object.keys(kinds) as TransactionKind[]).filter(
    (kind) => kind !== "transfer" || canTransfer,
  );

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

  const isTransfer = values.kind === "transfer";
  const isSaving =
    !isTransfer && savingsCategories.some(({ id }) => id === values.categoryId);
  // Imported cashback can be on a card, so editing it keeps the card.
  const accountChoices = usableAccounts.filter(
    ({ id, type }) =>
      !isIncome || type !== "card" || id === transaction?.accountId,
  );
  const accountId =
    accountChoices.find(({ id }) => id === values.accountId)?.id ?? null;
  const toAccountChoices = (isTransfer ? usableAccounts : ownAccounts).filter(
    ({ id }) => id !== accountId,
  );
  const toAccountId = getToAccountId();
  const usualDate = isIncome
    ? getLatestPayday(today, payday)
    : addDays(today, -1);
  const shortcutDate = scheduledDate?.date ?? usualDate;
  const amountInPaise = rupeesToPaise(values.amount);

  function getToAccountId() {
    if (!isTransfer && !isSaving) return null;
    const picked = toAccountChoices.find(({ id }) => id === values.toAccountId);
    const isOnlyChoice = isTransfer && toAccountChoices.length === 1;
    return (
      (picked ?? (isOnlyChoice ? toAccountChoices[0] : undefined))?.id ?? null
    );
  }

  function change(newValues: Partial<Values>) {
    setValues((values) => ({ ...values, ...newValues }));
  }

  // Follows the payment method until they pick an account themselves.
  function getAccountChange(kind: TransactionKind, paymentMethodId: string) {
    return hasPickedAccount
      ? {}
      : { accountId: getUsualAccountId(kind, paymentMethodId) };
  }

  function changeDate(date: string) {
    if (transaction) change({ date });
    else change({ date, month: getSalaryMonth(date, payday) });
  }

  function getDetails(amountInPaise: number): TransactionDetails {
    const { date, source, categoryId, paymentMethodId } = values;
    // Money that isn't put away can't fill a goal.
    const goalId = isSaving ? values.goalId : null;
    const note = values.note.trim();
    const shared = { amountInPaise, date, month, note, accountId };
    if (isTransfer && accountId && toAccountId)
      return { ...shared, type: "transfer", accountId, toAccountId };
    return isIncome
      ? { ...shared, type: "income", source }
      : {
          ...shared,
          type: "expense",
          categoryId,
          paymentMethodId,
          goalId,
          toAccountId,
        };
  }

  function getWarning(details: TransactionDetails) {
    const isScheduledBill =
      scheduledDate &&
      details.type === "expense" &&
      billPayments.some(
        ({ billId, billMonth }) =>
          billMonth === details.month &&
          bills.find(({ id }) => id === billId)?.categoryId ===
            details.categoryId,
      );
    if ((isBillPaid && !isIncome) || isScheduledBill) return "billPaid";

    const isRepeat =
      !transaction &&
      recent.status === "ready" &&
      recent.transactions.some((other) => isSameTransaction(other, details));
    if (isRepeat) return "repeat";

    const isCardBill = (item?: TransactionDetails) =>
      item?.type === "expense" && item.categoryId === cardBillCategoryId;
    if (!isCardBill(details) || isCardBill(transaction)) return undefined;
    if (getTrackedCards(accounts).length > 0) return "trackedCard";
    if (cardMode === "purchases") return "cardBill";
  }

  function getRefundErrors(): Errors {
    if (refunded === 0) return {};
    const firstRefund =
      refunds.status === "ready"
        ? refunds.items.map(({ date }) => date).toSorted()[0]
        : undefined;
    return {
      amount:
        (amountInPaise ?? 0) < refunded
          ? `${formatExactAmount(refunded)} already came back, so it can't be less.`
          : undefined,
      date:
        firstRefund && values.date > firstRefund
          ? `Its refund is from ${formatDate(firstRefund)}, so it can't be later.`
          : undefined,
    };
  }

  function submit(addAnother: boolean) {
    const refundErrors = getRefundErrors();
    const found: Errors = {
      amount: getAmountError(values.amount) ?? refundErrors.amount,
      date: refundErrors.date,
      category:
        isIncome || isTransfer || values.categoryId
          ? undefined
          : "Pick a category.",
      account: isTransfer && !accountId ? "Pick an account." : undefined,
      toAccount: isTransfer && !toAccountId ? "Pick an account." : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean) || !amountInPaise) return;

    if (scheduledDate && isClosed(occurrences, scheduledDate)) {
      showToast({
        tone: "error",
        message: "This date is already added or skipped",
        description: "It was done in another tab or on another device.",
      });
      closeDialog(formRef.current);
      return;
    }

    const details = getDetails(amountInPaise);
    const type = getWarning(details);
    if (type) setWarning({ type, details, addAnother });
    else save(details, addAnother);
  }

  function save(details: TransactionDetails, addAnother: boolean) {
    if (details.type === "expense")
      saveLastUsed("payment-method", uid, details.paymentMethodId);
    if (accounts.length > 0)
      saveLastUsed(
        getAccountKey(values.kind, values.paymentMethodId),
        uid,
        accountId,
      );

    if (transaction) {
      changeTransaction(transaction, details);
      closeDialog(formRef.current);
      return;
    }

    const canLink = scheduledDate ?? (!isIncome && !isBillPaid);
    const added = addTransaction(details, canLink ? link : undefined);
    if (!addAnother) {
      showToast(added);
      closeDialog(formRef.current);
      return;
    }

    setLastAdded(added);
    setLink(undefined);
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
    // Money put away can't have refunds.
    if (transaction && refunded === 0) return available;
    return available.filter(({ type }) => type !== "savings");
  }

  return (
    <>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            {transaction && (
              <Button
                variant="secondary"
                className="text-danger"
                onClick={() => onDelete(transaction)}
              >
                Delete
              </Button>
            )}
            {scheduledDate && <CancelButton />}
            {!transaction && !scheduledDate && (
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

        {!transaction && !scheduledDate && (
          <ChoiceGroup
            label="What are you adding?"
            hideLabel
            className={cn(
              "grid",
              canTransfer
                ? "grid-cols-2 min-[22rem]:grid-cols-4"
                : "grid-cols-3",
            )}
          >
            {kindsToOffer.map((kind) => (
              <Choice
                key={kind}
                name="kind"
                checked={kind === values.kind}
                onChange={() => {
                  change({
                    kind,
                    categoryId: getFirstCategoryId(kind),
                    goalId: null,
                    ...getAccountChange(kind, values.paymentMethodId),
                  });
                  setErrors({});
                }}
                className="px-1"
              >
                {kinds[kind].label}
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
        {transaction && refunded > 0 && (
          <div className="-my-2 flex items-center justify-between gap-3 text-sm tabular-nums">
            <p>
              <Amount paise={refunded} exact /> of this came back
            </p>
            <Button
              variant="link"
              className="px-0"
              onClick={() => {
                closeDialog(formRef.current);
                openRefunds(transaction.id);
              }}
            >
              See refunds
            </Button>
          </div>
        )}

        <DayChoice
          label={kinds[values.kind].dateLabel}
          value={values.date}
          shortcut={shortcutDate}
          weekStart={weekStart}
          error={errors.date}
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

        {isIncome && (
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
        )}
        {isIncome && !transaction && values.source === "refund" && (
          <p className="-mt-2 text-sm text-muted">
            Is the expense in your list? Open its menu and pick "Add refund"
            instead, so it lowers what you spent.
          </p>
        )}
        {!isIncome && !isTransfer && (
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
            <ChoiceGroup label="How did you pay?">
              {paymentMethods.map(({ id, name }) => (
                <Choice
                  key={id}
                  name="payment-method"
                  checked={id === values.paymentMethodId}
                  onChange={() =>
                    change({
                      paymentMethodId: id,
                      ...getAccountChange(values.kind, id),
                    })
                  }
                >
                  {name}
                </Choice>
              ))}
            </ChoiceGroup>
          </>
        )}

        {accountChoices.length > 0 && (
          <AccountPicker
            label={kinds[values.kind].accountLabel}
            name="account"
            noneLabel={isTransfer ? undefined : "No account"}
            accounts={accountChoices}
            value={accountId}
            error={errors.account}
            date={values.date}
            onChange={(accountId) => {
              setHasPickedAccount(true);
              change({ accountId });
            }}
          />
        )}
        {(isSaving || isTransfer) && toAccountChoices.length > 0 && (
          <AccountPicker
            label={
              isTransfer ? "To" : "Did it go into another of your accounts?"
            }
            name="to-account"
            noneLabel={isTransfer ? undefined : "No"}
            hint={
              isTransfer
                ? "This is still your money, so it isn't counted as spent, saved or received."
                : "Its balance goes up too. You don't need to add anything else."
            }
            accounts={toAccountChoices}
            value={toAccountId}
            error={errors.toAccount}
            date={values.date}
            onChange={(toAccountId) => change({ toAccountId })}
          />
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
