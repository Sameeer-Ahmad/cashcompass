import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { Amount } from "@/components/ui/amount";
import { getIncomeParts, getLimitNow } from "@/features/ai/budget/budget-plan";
import { getGoalPaths } from "@/features/ai/coach/coach-plan";
import type { Guide } from "@/features/ai/use-guide";
import { useAmounts } from "@/hooks/use-amounts";
import { useMonth } from "@/hooks/use-month";
import { formatShortRupees } from "@/lib/money";
import { formatCount } from "@/lib/text";

export function GuideTiles({ guide }: { guide: Guide }) {
  return (
    <nav aria-label="Money guide">
      <ul className="grid grid-cols-3 gap-2 tabular-nums sm:gap-3">
        <InsightsTile {...guide.insights} />
        <BudgetTile {...guide.budget} />
        <CoachTile {...guide.coach} />
      </ul>
    </nav>
  );
}

type TileProps = {
  to: string;
  name: string;
  // There is no room for the whole name on a phone.
  shortName?: string;
  chart: ReactNode;
  children: ReactNode;
};

function Tile({ to, name, shortName = name, chart, children }: TileProps) {
  const { monthSearch } = useMonth();

  return (
    <li className="@container flex min-w-0">
      <NavLink
        to={to + monthSearch}
        end
        className="flex min-h-20 min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 shadow-xs transition-colors hover:border-border-strong aria-[current=page]:border-transparent aria-[current=page]:bg-hero aria-[current=page]:text-hero-foreground @3xs:px-5 md:min-h-24"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold">
            <span className="@max-[9rem]:hidden">{name}</span>
            <span className="@[9rem]:hidden">{shortName}</span>
          </span>
          <span className="block text-base leading-tight font-bold tracking-tight proportional-nums @3xs:text-xl">
            {children}
          </span>
        </span>
        <span aria-hidden className="hidden h-11 shrink-0 @3xs:flex">
          {chart}
        </span>
      </NavLink>
    </li>
  );
}

// From ₹10 lakh on, the whole amount doesn't fit on a small phone.
const longAmount = 100_000_000;
const maxRings = 3;

function TileAmount({ paise }: { paise: number }) {
  const { isHidden } = useAmounts();
  return paise >= longAmount && !isHidden ? (
    formatShortRupees(paise)
  ) : (
    <Amount paise={paise} />
  );
}

function InsightsTile({ story }: Guide["insights"]) {
  const months = story?.savingsRates ?? [];
  const highest = Math.max(1, ...months.map(({ spent }) => spent));

  function getText() {
    if (!story) return "…";
    const { totals, totalsBefore, transactionCount } = story;
    if (transactionCount === 0) return "Nothing yet";
    if (!totalsBefore || totalsBefore.spent <= 0)
      return (
        <>
          <TileAmount paise={totals.spent} /> spent
        </>
      );
    const percent = Math.round((totals.spent / totalsBefore.spent - 1) * 100);
    if (percent === 0) return "Spent the same";
    if (percent >= 900) return "Spent much more";
    return `${percent > 0 ? "+" : "−"}${Math.abs(percent)}% spent`;
  }

  return (
    <Tile
      to="/guide"
      name="Insights"
      chart={
        <span className="flex items-end gap-1">
          {months.map(({ month, spent }) => (
            <span
              key={month}
              className="min-h-0.5 w-2 rounded-t-xs bg-current opacity-35 last:opacity-100"
              style={{ height: `${(Math.max(0, spent) / highest) * 100}%` }}
            />
          ))}
        </span>
      }
    >
      {getText()}
    </Tile>
  );
}

function BudgetTile({ plan }: Guide["budget"]) {
  const income = plan?.income ?? 0;
  const left = plan ? getIncomeParts(plan, getLimitNow).left : 0;
  const used = income > 0 ? Math.min(1, (income - left) / income) : 0;

  function getText() {
    if (!plan) return "…";
    if (income === 0) return "Add your income";
    return (
      <>
        <TileAmount paise={Math.abs(left)} /> {left < 0 ? "over" : "free"}
      </>
    );
  }

  return (
    <Tile
      to="/guide/budget-planner"
      name="Budget planner"
      shortName="Budget"
      chart={
        <span className="flex w-20 flex-col justify-center gap-1.5">
          <span className="h-2.5 rounded-full bg-current opacity-35" />
          <span
            className="h-2.5 min-w-2.5 rounded-full bg-current"
            style={{ width: `${used * 100}%` }}
          />
        </span>
      }
    >
      {getText()}
    </Tile>
  );
}

function CoachTile({ plan, answer }: Guide["coach"]) {
  const { thisMonth } = useMonth();
  const goals = plan?.goals ?? [];

  function getText() {
    if (!plan) return "…";
    if (goals.length === 0) return "Add a goal";
    if (answer) {
      const found = answer.result.suggestions.reduce(
        (sum, { amount }) => sum + amount * 100,
        0,
      );
      return (
        <>
          +<TileAmount paise={found} />
          <span className="sr-only"> a month you could save</span>
        </>
      );
    }
    const late = getGoalPaths(goals, 0, thisMonth).filter(
      ({ isLate }) => isLate,
    ).length;
    return late > 0 ? `${formatCount(late, "goal")} late` : "On time";
  }

  return (
    <Tile
      to="/guide/savings-coach"
      name="Savings coach"
      shortName="Savings"
      chart={
        <span className="flex items-center gap-1.5">
          {goals.slice(0, maxRings).map(({ goal, fraction }) => (
            <Ring key={goal.id} fraction={fraction} />
          ))}
          {goals.length > maxRings && (
            <span className="text-sm font-semibold">
              +{goals.length - maxRings}
            </span>
          )}
        </span>
      }
    >
      {getText()}
    </Tile>
  );
}

function Ring({ fraction }: { fraction: number }) {
  return (
    <svg viewBox="0 0 28 28" className="size-7 -rotate-90 fill-none">
      <circle
        cx="14"
        cy="14"
        r="11"
        className="stroke-current stroke-[6] opacity-25"
      />
      <circle
        cx="14"
        cy="14"
        r="11"
        pathLength={100}
        strokeDasharray={`${fraction * 100} 100`}
        className="stroke-current stroke-[6]"
      />
    </svg>
  );
}
