import { useState } from "react";
import { TextField, type TextFieldProps } from "@/components/ui/text-field";
import { useAmounts } from "@/hooks/use-amounts";
import { cn } from "@/lib/cn";
import { addCommas } from "@/lib/money";

type AmountFieldProps = Omit<TextFieldProps, "value" | "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
};

export function AmountField({
  onValueChange,
  className,
  ...props
}: AmountFieldProps) {
  const { isHidden } = useAmounts();
  const [isTyped, setIsTyped] = useState(false);

  function handleChange(input: HTMLInputElement) {
    const cursor = input.selectionStart ?? input.value.length;
    const isComma = (character: string) => character === ",";
    let charactersLeft = [...input.value.slice(0, cursor)].filter(
      (character) => !isComma(character),
    ).length;

    // Keep the cursor next to the same digit when commas move.
    input.value = addCommas(input.value);
    let newCursor = 0;
    while (charactersLeft > 0 && newCursor < input.value.length) {
      if (!isComma(input.value[newCursor])) charactersLeft--;
      newCursor++;
    }
    input.setSelectionRange(newCursor, newCursor);

    setIsTyped(true);
    onValueChange(input.value);
  }

  return (
    <TextField
      inputMode="decimal"
      autoComplete="off"
      onChange={(event) => handleChange(event.currentTarget)}
      className={cn(
        "pl-8 tabular-nums",
        isHidden &&
          !isTyped &&
          "not-focus:not-placeholder-shown:[-webkit-text-security:disc]",
        className,
      )}
      action={
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted"
        >
          ₹
        </span>
      }
      {...props}
    />
  );
}
