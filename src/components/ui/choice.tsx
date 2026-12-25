import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type ChoiceGroupProps = {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

export function ChoiceGroup({
  label,
  hideLabel,
  hint,
  error,
  className,
  children,
}: ChoiceGroupProps) {
  const id = useId();
  const message = error ?? hint;

  return (
    <div
      role="radiogroup"
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-invalid={error ? true : undefined}
      aria-describedby={message ? `${id}-message` : undefined}
      className="min-w-0 outline-none"
    >
      <p
        id={`${id}-label`}
        className={cn("mb-1.5 text-sm font-medium", hideLabel && "sr-only")}
      >
        {label}
      </p>
      {error && (
        <p id={`${id}-message`} className="mb-1.5 text-sm text-danger">
          {error}
        </p>
      )}
      <div className={cn("flex flex-wrap gap-2", className)}>{children}</div>
      {hint && !error && (
        <p id={`${id}-message`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Choice({
  children,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  return (
    <label
      className={cn(
        "relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-strong bg-card px-3 text-center text-sm font-medium hover:bg-foreground/5 has-checked:border-primary has-checked:bg-primary/10 has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-1 has-focus-visible:outline-brand has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className,
      )}
    >
      <input type="radio" className="sr-only" {...props} />
      {children}
    </label>
  );
}
