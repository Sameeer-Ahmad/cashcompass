import { CalendarClock, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { IconBadge } from "@/components/ui/icon-badge";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { getBillsToRemind, getDueLabel } from "@/lib/bills";
import { getMonth } from "@/lib/dates";
import { formatCount } from "@/lib/text";
import type { Transaction } from "@/lib/transactions";

export function BillsReminder({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const { bills, profile } = useUserData();
  const { today, thisMonth } = useMonth();
  const { overdue, dueThisWeek } = getBillsToRemind(
    bills,
    transactions,
    today,
    profile.weekStart,
  );
  const next = overdue[0] ?? dueThisWeek[0];
  if (!next) return null;
  const dueMonth = getMonth(next.dueDate);

  const parts = [];
  if (overdue.length > 0)
    parts.push(`${formatCount(overdue.length, "bill")} overdue`);
  if (dueThisWeek.length > 0)
    parts.push(`${formatCount(dueThisWeek.length, "bill")} due this week`);

  return (
    <Link
      to={dueMonth === thisMonth ? "/bills" : `/bills?month=${dueMonth}`}
      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-foreground/5"
    >
      <IconBadge
        icon={CalendarClock}
        className={
          overdue.length > 0
            ? "bg-danger/15 text-danger"
            : "bg-warning/15 text-warning"
        }
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{parts.join(", ")}</span>
        <span className="block truncate text-sm text-muted">
          {next.bill.name} · {getDueLabel(next.dueDate, today)}
        </span>
      </span>
      <ChevronRight className="size-5 text-muted" aria-hidden />
    </Link>
  );
}
