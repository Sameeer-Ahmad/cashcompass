import { CalendarSync } from "lucide-react";
import { ReminderLink } from "@/features/dashboard/reminder-link";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { getDueLabel } from "@/lib/bills";
import { getOpenOccurrences } from "@/lib/schedules";
import { formatCount } from "@/lib/text";

export function ScheduledReminder() {
  const { schedules, occurrences } = useUserData();
  const { today } = useMonth();
  const waiting = getOpenOccurrences(schedules, occurrences, today, today);
  const [first] = waiting;
  if (!first) return null;

  return (
    <ReminderLink
      to="/scheduled"
      icon={CalendarSync}
      isLate={first.date < today}
      title={`${formatCount(waiting.length, "repeating transaction")} to check`}
      text={`${first.schedule.name} · ${getDueLabel(first.date, today)}`}
    />
  );
}
