import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  hideLabel?: boolean;
  error?: string;
};

export function SelectField({
  label,
  hideLabel,
  error,
  className,
  ...props
}: SelectFieldProps) {
  const id = useId();

  return (
    <div className="grid min-w-0 gap-1.5">
      <label
        htmlFor={id}
        className={cn("text-sm font-medium", hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "min-h-11 w-full min-w-0 cursor-pointer appearance-none rounded-lg border border-muted/70 bg-card pr-10 pl-3 text-ellipsis aria-invalid:border-danger",
            className,
          )}
          {...props}
        />
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
