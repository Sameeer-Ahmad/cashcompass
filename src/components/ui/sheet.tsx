import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Sheet({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid animate-rise grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-xs",
        className,
      )}
      {...props}
    />
  );
}

export function SheetSection({
  className,
  ...props
}: ComponentProps<"section">) {
  return (
    <section
      className={cn("min-w-0 bg-card p-4 md:p-6", className)}
      {...props}
    />
  );
}
