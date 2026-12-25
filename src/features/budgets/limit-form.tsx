import { useState, type SubmitEvent } from "react";
import { Amount } from "@/components/ui/amount";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { formatMonth } from "@/lib/dates";
import type { CategorySpend } from "@/lib/limits";
import {
  getOptionalAmount,
  getOptionalAmountError,
  paiseToText,
} from "@/lib/money";

type LimitFormProps = {
  spend: CategorySpend;
  month: string;
  onSave: (amountInPaise: number | null) => void;
  onClose: () => void;
};

export function LimitForm({ spend, month, onSave, onClose }: LimitFormProps) {
  const { category, limit } = spend;
  const [text, setText] = useState(limit ? paiseToText(limit) : "");
  const [errors, setErrors] = useState<{ limit?: string }>({});
  const formRef = useFocusFirstError(errors);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = getOptionalAmountError(text);
    setErrors({ limit: error });
    if (error) return;
    onSave(getOptionalAmount(text) ?? null);
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title={`${category.name} limit`} onClose={onClose}>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">Save limit</Button>
          </>
        }
      >
        <AmountField
          label={`Limit for ${formatMonth(month)}`}
          hint="For this month only. Leave empty for none."
          value={text}
          onValueChange={setText}
          error={errors.limit}
          className="min-h-14 text-2xl font-semibold"
        />
        {category.monthlyLimitInPaise !== null && (
          <p className="text-sm text-muted">
            The usual limit is <Amount paise={category.monthlyLimitInPaise} />.
            You can change it in Settings, under Categories.
          </p>
        )}
      </DialogForm>
    </Dialog>
  );
}
