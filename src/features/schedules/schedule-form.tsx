import { useState, type SubmitEvent } from "react";
import { CategoryOptions } from "@/components/category-options";
import { DateField } from "@/components/date-picker";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { GoalPicker } from "@/features/transactions/goal-picker";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useUserData } from "@/hooks/use-user-data";
import { isActive } from "@/lib/accounts";
import { formatDate, getDayOfMonth, getToday } from "@/lib/dates";
import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import {
  frequencies,
  getEarliestDate,
  type Frequency,
  type Schedule,
  type ScheduleDetails,
} from "@/lib/schedules";
import { maxNameLength } from "@/lib/text";
import {
  incomeSources,
  maxNoteLength,
  type IncomeSource,
  type TransactionDetails,
} from "@/lib/transactions";

type ScheduleType = TransactionDetails["type"];

const typeNames: Record<ScheduleType, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Move money",
};

type Errors = {
  amount?: string;
  category?: string;
  account?: string;
  toAccount?: string;
  start?: string;
  end?: string;
};

type ScheduleFormProps = {
  schedule?: Schedule;
  onSave: (details: ScheduleDetails) => void;
  onClose: () => void;
};

export function ScheduleForm({ schedule, onSave, onClose }: ScheduleFormProps) {
  const { profile, categories, paymentMethods, accounts, bills } =
    useUserData();
  const today = getToday();
  const [type, setType] = useState<ScheduleType>(schedule?.type ?? "expense");
  // Until they type their own, the name comes from the category.
  const [typedName, setTypedName] = useState(schedule?.name);
  const [amount, setAmount] = useState(
    schedule ? paiseToText(schedule.amountInPaise) : "",
  );
  const [source, setSource] = useState<IncomeSource>(
    schedule?.type === "income" ? schedule.source : "salary",
  );
  const [categoryId, setCategoryId] = useState(
    schedule?.type === "expense" ? schedule.categoryId : "",
  );
  const [paymentMethodId, setPaymentMethodId] = useState(
    schedule?.type === "expense"
      ? schedule.paymentMethodId
      : paymentMethods[0].id,
  );
  const [goalId, setGoalId] = useState(
    schedule?.type === "expense" ? schedule.goalId : null,
  );
  const [pickedAccountId, setPickedAccountId] = useState(schedule?.accountId);
  const [pickedToAccountId, setPickedToAccountId] = useState(
    schedule?.type === "income" ? null : schedule?.toAccountId,
  );
  const [frequency, setFrequency] = useState<Frequency>(
    schedule?.frequency ?? "monthly",
  );
  const [startDate, setStartDate] = useState(schedule?.startDate ?? today);
  const [endDate, setEndDate] = useState(schedule?.endDate ?? null);
  const [note, setNote] = useState(schedule?.note ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useFocusFirstError(errors);

  const isTransfer = type === "transfer";
  const available = categories.filter(
    ({ id, isArchived }) =>
      !isArchived ||
      (schedule?.type === "expense" && schedule.categoryId === id),
  );
  const category = available.find(({ id }) => id === categoryId);
  const isSaving = type === "expense" && category?.type === "savings";

  const usableAccounts = accounts.filter(
    (account) =>
      isActive(account) ||
      account.id === schedule?.accountId ||
      (schedule?.type !== "income" && account.id === schedule?.toAccountId),
  );
  const ownAccounts = usableAccounts.filter(({ type }) => type !== "card");
  const fromAccounts = type === "income" ? ownAccounts : usableAccounts;
  const accountId =
    fromAccounts.find(({ id }) => id === pickedAccountId)?.id ?? null;
  const toAccounts = (isTransfer ? usableAccounts : ownAccounts).filter(
    ({ id }) => id !== accountId,
  );
  const toAccountId =
    ((isTransfer || isSaving) &&
      toAccounts.find(({ id }) => id === pickedToAccountId)?.id) ||
    null;

  function getUsualName() {
    if (isTransfer) return "Move money";
    return type === "income"
      ? incomeSources[source].label
      : (category?.name ?? "");
  }
  const name = typedName ?? getUsualName();

  const day = getDayOfMonth(startDate);
  const isRetimed =
    schedule !== undefined &&
    (schedule.frequency !== frequency || schedule.startDate !== startDate);
  const bill =
    type === "expense" &&
    bills.find((bill) => bill.isActive && bill.categoryId === categoryId);

  function getErrors(): Errors {
    const isTooEarly = startDate < getEarliestDate(today);
    return {
      amount: getAmountError(amount),
      category:
        type === "expense" && !category ? "Pick a category." : undefined,
      account: isTransfer && !accountId ? "Pick an account." : undefined,
      toAccount: isTransfer && !toAccountId ? "Pick an account." : undefined,
      start:
        isTooEarly && (!schedule || isRetimed)
          ? "Pick a day in the last 12 months, or later."
          : undefined,
      end:
        endDate && endDate < startDate
          ? "This is before the start."
          : undefined,
    };
  }

  function getActiveFrom() {
    if (!schedule) return startDate;
    if (!isRetimed) return schedule.activeFrom;
    return startDate > today ? startDate : today;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = getErrors();
    const amountInPaise = rupeesToPaise(amount);
    setErrors(found);
    if (Object.values(found).some(Boolean) || !amountInPaise) return;

    const shared = {
      name: name.trim() || getUsualName(),
      amountInPaise,
      frequency,
      startDate,
      endDate,
      activeFrom: getActiveFrom(),
      isActive: schedule?.isActive ?? true,
      note: note.trim(),
      accountId,
    };
    if (type === "income") onSave({ ...shared, type, source });
    else if (type === "expense")
      onSave({
        ...shared,
        type,
        categoryId,
        paymentMethodId,
        goalId: isSaving ? goalId : null,
        toAccountId,
      });
    else if (accountId && toAccountId)
      onSave({ ...shared, type, accountId, toAccountId });
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog
      title={schedule ? `Edit ${schedule.name}` : "Add repeating transaction"}
      onClose={onClose}
    >
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">{schedule ? "Save changes" : "Add"}</Button>
          </>
        }
      >
        {!schedule && (
          <ChoiceGroup
            label="What repeats?"
            hideLabel
            className="grid auto-cols-fr grid-flow-col"
          >
            {(["expense", "income", "transfer"] as const)
              .filter(
                (option) =>
                  option !== "transfer" || accounts.filter(isActive).length > 1,
              )
              .map((option) => (
                <Choice
                  key={option}
                  name="schedule-type"
                  checked={option === type}
                  onChange={() => {
                    setType(option);
                    setErrors({});
                  }}
                >
                  {typeNames[option]}
                </Choice>
              ))}
          </ChoiceGroup>
        )}

        {type === "expense" && (
          <SelectField
            label="Category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            error={errors.category}
          >
            <option value="" disabled>
              Pick a category
            </option>
            <CategoryOptions categories={available} />
          </SelectField>
        )}
        {type === "income" && (
          <SelectField
            label="Where is it from?"
            value={source}
            onChange={(event) => setSource(event.target.value as IncomeSource)}
          >
            {Object.entries(incomeSources).map(([option, { label }]) => (
              <option key={option} value={option}>
                {label}
              </option>
            ))}
          </SelectField>
        )}
        {bill && (
          <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">
            You already track {bill.name} in Monthly bills. Use only one of
            them, so the same payment isn't added twice.
          </p>
        )}
        <TextField
          label="Name"
          autoComplete="off"
          maxLength={maxNameLength}
          value={name}
          onChange={(event) => setTypedName(event.target.value)}
        />
        <AmountField
          label="Usual amount"
          hint="You can change it each time."
          value={amount}
          onValueChange={setAmount}
          error={errors.amount}
        />

        <ChoiceGroup
          label="How often?"
          className="grid grid-cols-2 min-[25rem]:grid-cols-4"
          hint={
            day > 28 && (frequency === "monthly" || frequency === "yearly")
              ? "Shorter months use their last day."
              : undefined
          }
        >
          {Object.entries(frequencies).map(([option, label]) => (
            <Choice
              key={option}
              name="frequency"
              checked={option === frequency}
              onChange={() => setFrequency(option as Frequency)}
              className="px-1"
            >
              {label}
            </Choice>
          ))}
        </ChoiceGroup>
        <div className="grid gap-1.5">
          <div className="grid items-start gap-3 min-[25rem]:grid-cols-2">
            <DateField
              label={schedule ? "Starting date" : "First date"}
              value={startDate}
              weekStart={profile.weekStart}
              onChange={setStartDate}
              error={errors.start}
            />
            <SelectField
              label="Ends"
              value={endDate ? "date" : "never"}
              onChange={(event) =>
                setEndDate(event.target.value === "date" ? startDate : null)
              }
            >
              <option value="never">Never</option>
              <option value="date">On a date</option>
            </SelectField>
            {endDate && (
              <div className="min-[25rem]:col-start-2">
                <DateField
                  label="Last date"
                  value={endDate}
                  weekStart={profile.weekStart}
                  onChange={setEndDate}
                  error={errors.end}
                />
              </div>
            )}
          </div>
          {isRetimed && (
            <p className="text-sm text-muted">
              The new dates count from{" "}
              {startDate > today ? formatDate(startDate) : "today"}. Earlier
              ones you haven't added are left out.
            </p>
          )}
        </div>

        {type === "expense" && (
          <SelectField
            label="Paid with"
            value={paymentMethodId}
            onChange={(event) => setPaymentMethodId(event.target.value)}
          >
            {paymentMethods.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
        )}
        {fromAccounts.length > 0 && (
          <SelectField
            label={type === "income" ? "Into which account?" : "From account"}
            value={accountId ?? ""}
            onChange={(event) => setPickedAccountId(event.target.value || null)}
            error={errors.account}
          >
            <option value="" disabled={isTransfer}>
              {isTransfer ? "Pick an account" : "No account"}
            </option>
            {fromAccounts.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
        )}
        {(isTransfer || isSaving) && toAccounts.length > 0 && (
          <SelectField
            label={
              isTransfer
                ? "To account"
                : "Does it go into another of your accounts?"
            }
            value={toAccountId ?? ""}
            onChange={(event) =>
              setPickedToAccountId(event.target.value || null)
            }
            error={errors.toAccount}
          >
            <option value="" disabled={isTransfer}>
              {isTransfer ? "Pick an account" : "No"}
            </option>
            {toAccounts.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
        )}
        {isSaving && (
          <GoalPicker
            value={goalId}
            onChange={(goal) => setGoalId(goal?.id ?? null)}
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
    </Dialog>
  );
}
