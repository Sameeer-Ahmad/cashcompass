import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
  error?: string;
  action?: ReactNode;
};

export function TextField({
  label,
  hint,
  error,
  action,
  className,
  ...props
}: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "min-h-11 w-full rounded-lg border border-muted/70 bg-card px-3 placeholder:text-muted aria-invalid:border-danger",
            className,
          )}
          {...props}
        />
        {action}
      </div>
      {message && (
        <p
          id={messageId}
          className={cn("text-xs text-muted", error && "text-danger")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
