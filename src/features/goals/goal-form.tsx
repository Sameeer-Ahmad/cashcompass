import { useState, type SubmitEvent } from "react";
import { Amount } from "@/components/ui/amount";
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
import {
  addMonths,
  formatMonth,
  formatMonthName,
  listMonths,
} from "@/lib/dates";
import {
  getLastGoalMonth,
  getMonthlyPart,
  type Goal,
  type GoalDetails,
} from "@/lib/goals";
import {
  getAmountError,
  getOptionalAmount,
  getOptionalAmountError,
  paiseToText,
  rupeesToPaise,
} from "@/lib/money";
import { formatCount, maxNameLength } from "@/lib/text";

type Errors = {
  name?: string;
  target?: string;
  starting?: string;
  category?: string;
};

type GoalFormProps = {
  goal?: Goal;
  // What was already put in, so the monthly part only covers the rest.
  putIn: number;
  onSave: (details: GoalDetails) => void;
  onClose: () => void;
};

export function GoalForm({ goal, putIn, onSave, onClose }: GoalFormProps) {
  const { today, thisMonth } = useMonth();
  const { categories } = useUserData();
  const savingsCategories = categories.filter(
    ({ id, type, isArchived }) =>
      type === "savings" && (!isArchived || id === goal?.categoryId),
  );

  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(
    goal ? paiseToText(goal.targetInPaise) : "",
  );
  const [starting, setStarting] = useState(
    goal?.startingAmountInPaise ? paiseToText(goal.startingAmountInPaise) : "",
  );
  const [startMonth, setStartMonth] = useState(goal?.startMonth ?? thisMonth);
  const [endMonth, setEndMonth] = useState(
    goal?.endMonth ?? addMonths(thisMonth, 5),
  );
  const [categoryId, setCategoryId] = useState(
    goal?.categoryId ??
      savingsCategories.find(({ id }) => id === "other-savings")?.id ??
      savingsCategories[0]?.id ??
      "",
  );
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useFocusFirstError(errors);

  const firstMonth = startMonth > thisMonth ? startMonth : thisMonth;
  const endMonths = listMonths(firstMonth, getLastGoalMonth(startMonth, today));
  // A goal that already ended keeps its month until another one is picked.
  if (!endMonths.includes(endMonth)) endMonths.unshift(endMonth);

  const targetInPaise = rupeesToPaise(target) ?? 0;
  const startingAmountInPaise = getOptionalAmount(starting) ?? 0;
  const monthsLeft = listMonths(firstMonth, endMonth).length;
  const monthlyPart = getMonthlyPart(
    targetInPaise - startingAmountInPaise - putIn,
    monthsLeft,
  );

  function changeStart(month: string) {
    // Keeps the same number of months.
    const months = listMonths(startMonth, endMonth).length;
    setStartMonth(month);
    setEndMonth(addMonths(month, months - 1));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Errors = {
      name: name.trim() ? undefined : "Enter a name.",
      target: getAmountError(target),
      starting: getOptionalAmountError(starting),
      category: categoryId
        ? undefined
        : "Add or bring back a savings category in Settings first.",
    };
    if (!found.target && !found.starting)
      if (startingAmountInPaise >= targetInPaise)
        found.starting = "Enter less than the target.";
    setErrors(found);
    if (found.name || found.target || found.starting || found.category) return;

    onSave({
      name: name.trim(),
      targetInPaise,
      startingAmountInPaise,
      startMonth,
      endMonth,
      categoryId,
    });
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title={goal ? "Edit goal" : "Add goal"} onClose={onClose}>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">{goal ? "Save changes" : "Add goal"}</Button>
          </>
        }
      >
        <TextField
          label="What are you saving for?"
          placeholder="New laptop"
          autoComplete="off"
          maxLength={maxNameLength}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <AmountField
          label="How much do you need?"
          value={target}
          onValueChange={setTarget}
          error={errors.target}
        />
        {!goal && (
          <ChoiceGroup label="When do you start?" className="grid grid-cols-2">
            {[thisMonth, addMonths(thisMonth, 1)].map((month) => (
              <Choice
                key={month}
                name="start-month"
                checked={month === startMonth}
                onChange={() => changeStart(month)}
              >
                {formatMonthName(month)}
              </Choice>
            ))}
          </ChoiceGroup>
        )}
        <SelectField
          label="When do you need it?"
          value={endMonth}
          onChange={(event) => setEndMonth(event.target.value)}
        >
          {endMonths.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </SelectField>
        {monthlyPart > 0 && monthsLeft > 0 && (
          <output className="block rounded-lg bg-brand/10 p-3 tabular-nums">
            <strong className="font-semibold">
              <Amount paise={monthlyPart} /> a month
            </strong>{" "}
            for {formatCount(monthsLeft, "month")}
          </output>
        )}
        <AmountField
          label="Already saved (optional)"
          hint="Money you put away before you started using this goal."
          value={starting}
          onValueChange={setStarting}
          error={errors.starting}
        />
        <SelectField
          label="Where do you keep it?"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          error={errors.category}
        >
          {savingsCategories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
      </DialogForm>
    </Dialog>
  );
}
