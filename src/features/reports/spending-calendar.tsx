import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import {
  addDays,
  formatDay,
  getDayOfMonth,
  getFirstDay,
  getLastDay,
  getWeekday,
  getWeekdayName,
} from "@/lib/dates";
import type { getAverageDays } from "@/lib/reports";

// From the quietest days to the most expensive ones.
const shades = [
  "bg-primary/10",
  "bg-primary/25",
  "bg-primary/65 text-[#111917]",
  "bg-primary text-on-primary",
];

type SpendingCalendarProps = {
  month: string;
  days: Map<string, number>;
  averageDay: ReturnType<typeof getAverageDays>;
};

export function SpendingCalendar({
  month,
  days,
  averageDay,
}: SpendingCalendarProps) {
  const { today } = useMonth();
  const { profile } = useUserData();
  const highest = Math.max(0, ...days.values());
  const [pickedDate, setPickedDate] = useState(
    [...days].find(([, paise]) => paise === highest)?.[0],
  );
  const firstWeekday = profile.weekStart === "monday" ? 1 : 0;
  const weekdays = Array.from(
    { length: 7 },
    (_, index) => (firstWeekday + index) % 7,
  );
  const dates = Array.from(
    { length: getDayOfMonth(getLastDay(month)) },
    (_, index) => addDays(getFirstDay(month), index),
  );

  function getShade(paise: number) {
    if (paise === 0) return "border border-border text-muted";
    const share = Math.sqrt(paise / highest);
    return shades[Math.min(3, Math.floor(share * 4))];
  }

  function getTitle() {
    if (!averageDay) return "When you spend";
    const { weekday, weekend } = averageDay;
    if (weekend > weekday * 1.15) return "Weekends cost you more";
    if (weekday > weekend * 1.15) return "Weekdays cost you more";
    return "You spend about the same every day";
  }

  return (
    <Card className="tabular-nums">
      <SectionTitle>{getTitle()}</SectionTitle>
      <p className="-mt-3 mb-4 text-sm text-muted">
        {averageDay ? (
          <>
            About <Amount paise={averageDay.weekend} /> on a weekend day and{" "}
            <Amount paise={averageDay.weekday} /> on a weekday, without bills.
          </>
        ) : (
          "Everyday spending, without bills. The pattern shows after about 4 weeks."
        )}
      </p>
      <div className="grid grid-cols-7 gap-1.5 text-center text-sm">
        {weekdays.map((weekday) => (
          <span key={weekday} aria-hidden className="text-xs text-muted">
            {getWeekdayName(weekday).slice(0, 3)}
          </span>
        ))}
        {dates.map((date, index) => {
          const paise = days.get(date) ?? 0;
          return (
            <button
              key={date}
              type="button"
              disabled={date > today}
              aria-pressed={date === pickedDate}
              onClick={() => setPickedDate(date)}
              style={
                index === 0
                  ? {
                      gridColumnStart:
                        ((getWeekday(date) - firstWeekday + 7) % 7) + 1,
                    }
                  : undefined
              }
              className={cn(
                "min-h-11 rounded-lg font-semibold outline-offset-2 enabled:cursor-pointer aria-pressed:outline-2 aria-pressed:outline-foreground",
                date > today
                  ? "border border-dashed border-border font-normal text-muted"
                  : getShade(paise),
              )}
            >
              <span aria-hidden>{getDayOfMonth(date)}</span>
              <span className="sr-only">
                {formatDay(date, today)}
                {date <= today && (
                  <>
                    , <Amount paise={paise} />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-4 font-semibold">
        {pickedDate ? (
          <>
            {formatDay(pickedDate, today)}:{" "}
            <Amount paise={days.get(pickedDate) ?? 0} />
          </>
        ) : (
          "Nothing spent yet, apart from bills"
        )}
      </p>
    </Card>
  );
}
