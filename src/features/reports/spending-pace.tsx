import { useState, type PointerEvent } from "react";
import { Amount } from "@/components/ui/amount";
import { addMonths, formatMonthName, formatShortDate } from "@/lib/dates";
import { formatPercent } from "@/lib/money";

type SpendingPaceProps = {
  month: string;
  // What was spent up to each day.
  now: number[];
  before: number[];
};

export function SpendingPace({ month, now, before }: SpendingPaceProps) {
  const [activeDay, setActiveDay] = useState<number>();
  const dayCount = Math.max(31, now.length, before.length);
  const highest = Math.max(...now, ...before);
  if (now.length === 0 || highest <= 0)
    return <p className="text-muted">No spending yet this month.</p>;

  const lastMonthName = formatMonthName(addMonths(month, -1));
  const spentNow = now[now.length - 1];
  const spentBefore = before[Math.min(now.length, before.length) - 1] ?? 0;

  const getX = (index: number) => (index / (dayCount - 1)) * 100;
  // Refunds can take it below zero, which is under the chart.
  const getY = (paise: number) => 100 - (Math.max(0, paise) / highest) * 100;
  const getPath = (totals: number[]) =>
    totals
      .map(
        (paise, index) => `${index ? "L" : "M"}${getX(index)} ${getY(paise)}`,
      )
      .join("");

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - left) / width) * (dayCount - 1));
    setActiveDay(Math.min(dayCount - 1, Math.max(0, index)));
  }

  function renderComparison() {
    if (spentNow < 0) return "More came back than you spent this month.";
    if (spentBefore <= 0)
      return `There's nothing in ${lastMonthName} to compare with.`;
    const change = formatPercent(Math.abs(spentNow - spentBefore), spentBefore);
    if (change === "0%")
      return `About the same as by this day in ${lastMonthName}.`;
    return (
      <>
        You've spent{" "}
        <strong className="font-semibold text-foreground">
          {change} {spentNow > spentBefore ? "more" : "less"}
        </strong>{" "}
        than by this day in {lastMonthName}.
      </>
    );
  }

  const day = activeDay ?? now.length - 1;

  return (
    <div className="tabular-nums">
      <p className="text-muted">{renderComparison()}</p>
      <div aria-hidden>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
          <li className="flex items-center gap-2">
            <span className="h-0.5 w-5 bg-brand" />
            {formatMonthName(month)}
            {day < now.length && (
              <span className="font-semibold text-foreground">
                <Amount paise={now[day]} />
              </span>
            )}
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-muted" />
            {lastMonthName}
            {day < before.length && (
              <span className="font-semibold text-foreground">
                <Amount paise={before[day]} />
              </span>
            )}
          </li>
          <li className="ml-auto">
            Up to{" "}
            {day < now.length
              ? formatShortDate(`${month}-${String(day + 1).padStart(2, "0")}`)
              : `day ${day + 1}`}
          </li>
        </ul>
        <div
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onPointerLeave={() => setActiveDay(undefined)}
          className="relative mt-4 h-44 touch-pan-y border-b border-border-strong"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="size-full animate-reveal overflow-visible fill-none"
          >
            <path
              d={getPath(before)}
              vectorEffect="non-scaling-stroke"
              strokeWidth="2"
              strokeDasharray="5 5"
              className="stroke-muted"
            />
            <path
              d={getPath(now)}
              vectorEffect="non-scaling-stroke"
              strokeWidth="2.5"
              strokeLinejoin="round"
              className="stroke-brand"
            />
          </svg>
          {activeDay !== undefined && (
            <span
              className="absolute inset-y-0 w-px bg-border-strong"
              style={{ left: `${getX(activeDay)}%` }}
            />
          )}
          {day < now.length && (
            <span
              className="absolute size-3 -translate-1/2 rounded-full border-2 border-card bg-brand"
              style={{ left: `${getX(day)}%`, top: `${getY(now[day])}%` }}
            />
          )}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>1</span>
          <span>{Math.ceil(dayCount / 2)}</span>
          <span>{dayCount}</span>
        </div>
      </div>
    </div>
  );
}
