import { useState, type SubmitEvent } from "react";
import { CategoryOptions } from "@/components/category-options";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { getNextRoundDates, type Bill, type BillDetails } from "@/lib/bills";
import {
  formatShortDate,
  getDayInMonth,
  getDayOfMonth,
  getFirstDay,
} from "@/lib/dates";
import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import { maxNameLength } from "@/lib/text";

const days = Array.from({ length: 31 }, (_, index) => index + 1);

type Errors = { name?: string; category?: string; amount?: string };

type BillFormProps = {
  bill?: Bill;
  onSave: (details: BillDetails) => void;
  onClose: () => void;
};

export function BillForm({ bill, onSave, onClose }: BillFormProps) {
  const { today, thisMonth } = useMonth();
  const { categories } = useUserData();
  const available = categories.filter(
    ({ id, isArchived }) => !isArchived || id === bill?.categoryId,
  );
  const [categoryId, setCategoryId] = useState(bill?.categoryId ?? "");
  // Until they type their own, the name and amount come from the category.
  const [typedName, setTypedName] = useState(bill?.name);
  const [typedAmount, setTypedAmount] = useState(
    bill && paiseToText(bill.amountInPaise),
  );
  const [billDay, setBillDay] = useState(bill?.billDay ?? null);
  const [dueDay, setDueDay] = useState(bill?.dueDay ?? getDayOfMonth(today));
  const [startsThisMonth, setStartsThisMonth] = useState(
    Boolean(bill && bill.addedOn <= getDayInMonth(thisMonth, bill.dueDay)),
  );
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useFocusFirstError(errors);

  const category = available.find(({ id }) => id === categoryId);
  const usualAmount = category?.monthlyLimitInPaise;
  const name = typedName ?? category?.name ?? "";
  const amount = typedAmount ?? (usualAmount ? paiseToText(usualAmount) : "");
  const next = getNextRoundDates({ billDay, dueDay }, today);
  const dueThisMonth = getDayInMonth(thisMonth, dueDay);
  const isNew = !bill || bill.addedOn >= getFirstDay(thisMonth);
  const canPickStart = isNew && dueThisMonth < today;

  function getStart() {
    if (canPickStart) return startsThisMonth ? getFirstDay(thisMonth) : today;
    return bill?.addedOn ?? today;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountInPaise = rupeesToPaise(amount);
    const found: Errors = {
      name: name.trim() ? undefined : "Enter a name.",
      category: category ? undefined : "Pick a category.",
      amount: getAmountError(amount),
    };
    setErrors(found);
    if (found.name || found.category || found.amount || !amountInPaise) return;

    onSave({
      name: name.trim(),
      categoryId,
      amountInPaise,
      billDay,
      dueDay,
      isActive: bill?.isActive ?? true,
      addedOn: getStart(),
    });
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title={bill ? "Edit bill" : "Add bill"} onClose={onClose}>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">{bill ? "Save changes" : "Add bill"}</Button>
          </>
        }
      >
        <SelectField
          label="What is it for?"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          error={errors.category}
        >
          <option value="" disabled>
            Pick a category
          </option>
          <CategoryOptions categories={available} />
        </SelectField>
        <TextField
          label="Name"
          autoComplete="off"
          maxLength={maxNameLength}
          value={name}
          onChange={(event) => setTypedName(event.target.value)}
          error={errors.name}
        />
        <AmountField
          label="Usual amount"
          hint="You can change it each time you pay."
          value={amount}
          onValueChange={setTypedAmount}
          error={errors.amount}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Bill comes on"
            value={billDay ?? ""}
            onChange={(event) =>
              setBillDay(event.target.value ? Number(event.target.value) : null)
            }
          >
            <option value="">No bill date</option>
            {days.map((day) => (
              <option key={day} value={day}>
                Day {day}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Pay by"
            value={dueDay}
            onChange={(event) => setDueDay(Number(event.target.value))}
          >
            {days.map((day) => (
              <option key={day} value={day}>
                Day {day}
              </option>
            ))}
          </SelectField>
        </div>
        {canPickStart && (
          <ChoiceGroup
            label="Which bill comes first?"
            hint={`Pick ${formatShortDate(dueThisMonth)} if you still have to pay it.`}
            className="grid grid-cols-2"
          >
            {[next.dueDate, dueThisMonth].map((dueDate) => (
              <Choice
                key={dueDate}
                name="first-bill"
                checked={startsThisMonth === (dueDate === dueThisMonth)}
                onChange={() => setStartsThisMonth(dueDate === dueThisMonth)}
              >
                Due on {formatShortDate(dueDate)}
              </Choice>
            ))}
          </ChoiceGroup>
        )}
        <output className="block text-sm text-muted empty:hidden">
          {next.billDate &&
            `The bill from ${formatShortDate(next.billDate)} is due on ${formatShortDate(next.dueDate)}.`}
          {!next.billDate &&
            !canPickStart &&
            `Next due on ${formatShortDate(next.dueDate)}.`}
          {(dueDay > 28 || (billDay ?? 0) > 28) &&
            " Shorter months use their last day."}
        </output>
      </DialogForm>
    </Dialog>
  );
}
