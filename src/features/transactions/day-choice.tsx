import { CalendarDays } from "lucide-react";
import { DatePicker } from "@/components/date-picker";
import { cn } from "@/lib/cn";
import {
  addDays,
  formatDate,
  formatShortDate,
  getToday,
  type WeekStart,
} from "@/lib/dates";

type DayChoiceProps = {
  label: string;
  value: string;
  // Offered next to today: yesterday, or the last payday.
  shortcut: string;
  weekStart: WeekStart;
  error?: string;
  onChange: (date: string) => void;
};

function getChipClass(isPicked: boolean) {
  return cn(
    "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border-strong bg-card px-3.5 text-sm font-medium tabular-nums hover:bg-foreground/5",
    isPicked &&
      "border-primary bg-primary/10 font-semibold hover:bg-primary/10",
  );
}

export function DayChoice({
  label,
  value,
  shortcut,
  weekStart,
  error,
  onChange,
}: DayChoiceProps) {
  const today = getToday();
  const days = shortcut === today ? [today] : [today, shortcut];
  const isOther = !days.includes(value);

  function getName(day: string) {
    if (day === today) return "Today";
    return day === addDays(today, -1) ? "Yesterday" : formatShortDate(day);
  }

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            aria-pressed={day === value}
            onClick={() => onChange(day)}
            className={getChipClass(day === value)}
          >
            {getName(day)}
          </button>
        ))}
        <DatePicker
          label={
            isOther ? `${formatDate(value)}. Pick another day` : "Pick a day"
          }
          value={value}
          weekStart={weekStart}
          onChange={onChange}
          className={getChipClass(isOther)}
        >
          <CalendarDays className="size-4" aria-hidden />
          {isOther ? formatDate(value) : "Pick a day"}
        </DatePicker>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
