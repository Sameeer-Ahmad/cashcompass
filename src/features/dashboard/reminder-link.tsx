import { ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { IconBadge } from "@/components/ui/icon-badge";

type ReminderLinkProps = {
  to: string;
  icon: LucideIcon;
  isLate: boolean;
  title: string;
  text: string;
};

export function ReminderLink({
  to,
  icon,
  isLate,
  title,
  text,
}: ReminderLinkProps) {
  return (
    <Link
      to={to}
      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-foreground/5"
    >
      <IconBadge
        icon={icon}
        className={
          isLate ? "bg-danger/15 text-danger" : "bg-warning/15 text-warning"
        }
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block wrap-anywhere text-sm text-muted">{text}</span>
      </span>
      <ChevronRight className="size-5 text-muted" aria-hidden />
    </Link>
  );
}
