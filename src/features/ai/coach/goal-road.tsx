import { Flag } from "lucide-react";
import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import type { GoalPath } from "@/features/ai/coach/coach-plan";
import { useMonth } from "@/hooks/use-month";
import { cn } from "@/lib/cn";
import {
  addMonths,
  formatMonth,
  formatShortMonth,
  listMonths,
} from "@/lib/dates";
import { formatCount } from "@/lib/text";

const shortListLength = 5;
const minMonths = 8;
const maxMonths = 24;

function countMonths(from: string, to: string) {
  return from <= to
    ? listMonths(from, to).length - 1
    : -(listMonths(to, from).length - 1);
}

// Each goal's way to the month it's ready. The flags move when they save more.
export function GoalRoad({ paths }: { paths: GoalPath[] }) {
  const { thisMonth } = useMonth();
  const [isAllShown, setIsAllShown] = useState(false);
  const shown = isAllShown ? paths : paths.slice(0, shortListLength);
  const getDistance = (month: string) =>
    Math.max(0, countMonths(thisMonth, month));
  const farthest = Math.max(
    ...shown.flatMap(({ goal, readyNow, readyMonth }) =>
      [goal.endMonth, readyNow, readyMonth].map((month) =>
        month ? getDistance(month) : 0,
      ),
    ),
  );
  // A multiple of 4, so the months under the road are evenly apart.
  const length = Math.min(
    maxMonths,
    Math.max(minMonths, Math.ceil((farthest + 1) / 4) * 4),
  );
  const getLeft = (month: string) =>
    `${Math.min(1, getDistance(month) / length) * 100}%`;
  const ticks = [0, 1, 2, 3].map((part) =>
    addMonths(thisMonth, (part * length) / 4),
  );
  const lateCount = paths.filter(({ isLate }) => isLate).length;
  const hasExtra = paths.some(({ extra }) => extra > 0);

  function getTitle() {
    if (lateCount === 0)
      return paths.length === 1
        ? "Your goal is ready on time"
        : "All your goals are ready on time";
    return `${lateCount} of ${formatCount(paths.length, "goal")} would be late`;
  }

  return (
    <section className="animate-rise rounded-2xl bg-linear-to-br from-hero to-hero-end p-4 text-hero-foreground tabular-nums shadow-xs md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 aria-live="polite" className="text-xl font-semibold">
            {getTitle()}
          </h2>
          <p className="mt-1 text-hero-muted">
            {hasExtra
              ? "If you save the extra money below every month."
              : "If you keep putting in what you did in the last months."}
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-hero-muted">
          <li className="flex items-center gap-2">
            <span
              aria-hidden
              className="h-4 w-0.5 rounded bg-hero-foreground"
            />
            When you want it
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-3 rounded-full bg-hero-accent" />
            When it's ready
          </li>
        </ul>
      </div>

      <ul className="mt-6 grid gap-6">
        {shown.map((path) => (
          <Lane key={path.goal.id} path={path} getLeft={getLeft} />
        ))}
      </ul>
      <div
        aria-hidden
        className="mx-4 mt-3 grid grid-cols-4 text-xs text-hero-muted lg:ml-56"
      >
        {ticks.map((month, index) => (
          <span key={month}>
            {index === 0
              ? "Now"
              : `${formatShortMonth(month)} ${month.slice(2, 4)}`}
          </span>
        ))}
      </div>
      {paths.length > shortListLength && (
        <button
          type="button"
          aria-expanded={isAllShown}
          onClick={() => setIsAllShown(!isAllShown)}
          className="mt-4 min-h-11 cursor-pointer rounded-lg bg-hero-foreground/15 px-4 text-sm font-semibold hover:bg-hero-foreground/25"
        >
          {isAllShown ? "Show fewer goals" : `Show all ${paths.length} goals`}
        </button>
      )}
    </section>
  );
}

function Lane({
  path: { goal, saved, fraction, extra, readyNow, readyMonth, isLate },
  getLeft,
}: {
  path: GoalPath;
  getLeft: (month: string) => string;
}) {
  const sooner = readyNow && readyMonth ? countMonths(readyMonth, readyNow) : 0;

  function getReadyText() {
    if (!readyMonth) return "No money is going in yet";
    const late = countMonths(goal.endMonth, readyMonth);
    const timing = late > 0 ? `${formatCount(late, "month")} late` : "on time";
    return `Ready in ${formatMonth(readyMonth)}, ${timing}`;
  }

  return (
    <li className="grid items-center gap-x-6 gap-y-2 lg:grid-cols-[11.5rem_1fr]">
      <div className="min-w-0">
        <h3 className="wrap-anywhere font-semibold">{goal.name}</h3>
        <p className="text-sm text-hero-muted">
          <Amount paise={saved} /> saved so far, {Math.floor(fraction * 100)}%
        </p>
      </div>
      <div className="min-w-0">
        <div aria-hidden className="relative mx-4 h-11">
          <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-hero-foreground/15" />
          {readyMonth && (
            <span
              className={cn(
                "absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full transition-[width] duration-500",
                isLate ? "bg-gold" : "bg-hero-accent",
              )}
              style={{ width: getLeft(readyMonth) }}
            />
          )}
          <span
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded bg-hero-foreground"
            style={{ left: getLeft(goal.endMonth) }}
          />
          {readyMonth && (
            <span
              className={cn(
                "absolute top-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full text-hero transition-[left] duration-500",
                isLate ? "bg-gold" : "bg-hero-accent",
              )}
              style={{ left: getLeft(readyMonth) }}
            >
              <Flag className="size-4" />
            </span>
          )}
        </div>
        <p className="text-sm">
          <span className="font-semibold">{getReadyText()}</span>
          <span className="text-hero-muted">
            {" "}
            · Wanted by {formatMonth(goal.endMonth)}
            {extra > 0 && (
              <>
                {" "}
                · <Amount paise={extra} /> more a month
                {sooner > 0 && `, ${formatCount(sooner, "month")} sooner`}
              </>
            )}
          </span>
        </p>
      </div>
    </li>
  );
}
