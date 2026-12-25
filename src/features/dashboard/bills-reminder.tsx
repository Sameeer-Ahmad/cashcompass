import { CalendarClock } from "lucide-react";
import { ReminderLink } from "@/features/dashboard/reminder-link";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { getBillsToRemind, getDueLabel } from "@/lib/bills";
import { getMonth } from "@/lib/dates";
import { formatCount } from "@/lib/text";

export function BillsReminder() {
  const { bills, billPayments, profile } = useUserData();
  const { today, thisMonth } = useMonth();
  const { overdue, dueThisWeek } = getBillsToRemind(
    bills,
    billPayments,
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
    <ReminderLink
      to={dueMonth === thisMonth ? "/bills" : `/bills?month=${dueMonth}`}
      icon={CalendarClock}
      isLate={overdue.length > 0}
      title={parts.join(", ")}
      text={`${next.bill.name} · ${getDueLabel(next.dueDate, today)}`}
    />
  );
}
