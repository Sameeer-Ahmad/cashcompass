import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "animate-rise rounded-2xl border border-border bg-card p-4 shadow-xs md:p-6",
        className,
      )}
      {...props}
    />
  );
}
