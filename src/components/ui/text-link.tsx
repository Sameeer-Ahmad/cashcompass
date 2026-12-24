import { Link, type LinkProps } from "react-router";
import { cn } from "@/lib/cn";

export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 items-center text-sm font-medium text-link underline underline-offset-4",
        className,
      )}
      {...props}
    />
  );
}
