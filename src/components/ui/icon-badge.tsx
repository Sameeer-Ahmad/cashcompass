import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type IconBadgeProps = { icon: LucideIcon; className: string };

export function IconBadge({ icon: Icon, className }: IconBadgeProps) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
