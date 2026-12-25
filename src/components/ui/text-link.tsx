import { Link, type LinkProps } from "react-router";
import { cn } from "@/lib/cn";

export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 items-center text-sm font-semibold text-link underline-offset-4 hover:underline",
        className,
      )}
      {...props}
    />
  );
}
