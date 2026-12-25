import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SegmentsProps<Value extends string> = {
  label: string;
  options: Partial<Record<Value, ReactNode>>;
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
};

export function Segments<Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentsProps<Value>) {
  const entries = Object.entries(options) as [Value, ReactNode][];

  return (
    <fieldset className={cn("flex w-fit rounded-xl bg-border p-1", className)}>
      <legend className="sr-only">{label}</legend>
      {entries.map(([option, content]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="flex min-h-9 flex-1 pointer-coarse:min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap text-muted transition-colors hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {content}
        </button>
      ))}
    </fieldset>
  );
}
