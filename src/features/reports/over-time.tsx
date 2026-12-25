import { useState } from "react";
import { getAxisTop } from "@/components/charts/axis";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Segments } from "@/components/ui/segments";
import { Skeleton } from "@/components/ui/skeleton";
import { useAmounts } from "@/hooks/use-amounts";
import { useMonth } from "@/hooks/use-month";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import {
  addMonths,
  formatMonth,
  formatShortMonth,
  getMonth,
  listMonths,
} from "@/lib/dates";
import { formatChange, formatPercent, formatShortRupees } from "@/lib/money";
import { getMonthsPeriod, getYearLabel, getYearStart } from "@/lib/period";
import { filterByAccount, getTrends, type Trend } from "@/lib/reports";
import { getTryAgainText } from "@/lib/text";

const series = [
  { key: "received", label: "Received", className: "bg-chart-received" },
  { key: "spent", label: "Spent", className: "bg-foreground" },
  { key: "saved", label: "Saved", className: "bg-brand" },
] as const;

const maxYears = 5;

type Span = "6" | "12" | "years";

export function OverTime({ accountId }: { accountId: string }) {
  const { month } = useMonth();
  const { categories } = useUserData();
  const [span, setSpan] = useState<Span>("6");
  const isYears = span === "years";
  const firstYear = addMonths(getYearStart(month), (1 - maxYears) * 12);
  // The 12 months always load, so switching between them is instant. The years
  // before that only load when they're asked for.
  const list = useTransactions({
    from: isYears ? firstYear : addMonths(month, -11),
    to: isYears ? addMonths(firstYear, maxYears * 12 - 1) : month,
  });

  function getPeriods() {
    if (isYears)
      return Array.from({ length: maxYears }, (_, index) =>
        getMonthsPeriod(addMonths(firstYear, index * 12), 12),
      );
    return listMonths(addMonths(month, 1 - Number(span)), month).map((month) =>
      getMonthsPeriod(month, 1),
    );
  }

  function renderContent() {
    if (list.status === "loading") return <Skeleton className="h-64" />;
    if (list.status === "error")
      return (
        <p className="text-muted">
          We couldn't load these {isYears ? "years" : "months"}.{" "}
          {getTryAgainText()}
        </p>
      );

    const trends = getTrends(
      filterByAccount(list.transactions, accountId),
      categories,
      getPeriods(),
    );
    if (trends.length === 0)
      return (
        <p className="text-muted">
          Nothing in these {isYears ? "years" : "months"} yet.
        </p>
      );
    return (
      <>
        <TrendBars trends={trends} isYears={isYears} />
        <TrendTable trends={trends.toReversed()} isYears={isYears} />
      </>
    );
  }

  return (
    <Card>
      <SectionTitle
        action={
          <Segments
            label="How far back"
            options={{ "6": "6 months", "12": "12 months", years: "Years" }}
            value={span}
            onChange={setSpan}
          />
        }
      >
        {isYears ? "Year by year" : "Month by month"}
      </SectionTitle>
      {isYears && (
        <p className="-mt-3 mb-5 text-sm text-muted">
          Financial years, from April to March.
        </p>
      )}
      {renderContent()}
    </Card>
  );
}

type TrendsProps = { trends: Trend[]; isYears: boolean };

function getName({ period }: Trend, isYears: boolean) {
  const month = getMonth(period.from);
  return isYears ? getYearLabel(month) : formatMonth(month);
}

// Hidden from screen readers, because the table below has the same numbers.
function TrendBars({ trends, isYears }: TrendsProps) {
  const { isHidden } = useAmounts();
  const [activeStart, setActiveStart] = useState<string>();
  const top = getAxisTop(
    Math.max(
      1,
      ...trends.flatMap(({ received, spent, saved }) => [
        received,
        spent,
        saved,
      ]),
    ),
  );
  const active = trends.find(({ period }) => period.from === activeStart);

  return (
    <div
      aria-hidden
      onPointerLeave={() => setActiveStart(undefined)}
      className="tabular-nums"
    >
      <div className="flex min-h-6 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
        {active && (
          <span className="font-semibold text-foreground">
            {getName(active, isYears)}
          </span>
        )}
        {series.map(({ key, label, className }) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-xs", className)} />
            {label}
            {active && (
              <span className="font-semibold text-foreground">
                <Amount paise={active[key]} />
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="relative mt-4 h-52">
        {[1, 0.5, 0].map((part) => (
          <div
            key={part}
            className="absolute inset-x-0 border-t border-border"
            style={{ top: `${(1 - part) * 100}%` }}
          >
            {part > 0 && !isHidden && (
              <span className="absolute top-0.5 left-0 text-xs text-muted">
                {formatShortRupees(top * part)}
              </span>
            )}
          </div>
        ))}
        <div className={cn("relative flex h-full", !isHidden && "pl-12")}>
          {trends.map((trend) => {
            const start = trend.period.from;
            return (
              <div
                key={start}
                onPointerEnter={() => setActiveStart(start)}
                onPointerDown={() => setActiveStart(start)}
                className={cn(
                  "flex h-full flex-1 items-end justify-center gap-0.5 px-0.5 transition-opacity",
                  activeStart && activeStart !== start && "opacity-40",
                )}
              >
                {series.map(({ key, className }) => (
                  <span
                    key={key}
                    className={cn(
                      "w-full max-w-4 origin-bottom animate-grow-up rounded-t",
                      className,
                    )}
                    style={{
                      height: `${(Math.max(0, trend[key]) / top) * 100}%`,
                    }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div
        className={cn("mt-1.5 flex text-xs text-muted", !isHidden && "pl-12")}
      >
        {trends.map((trend) => (
          <span key={trend.period.from} className="flex-1 text-center">
            {isYears
              ? getName(trend, isYears)
              : formatShortMonth(getMonth(trend.period.from))}
          </span>
        ))}
      </div>
    </div>
  );
}

function TrendTable({ trends, isYears }: TrendsProps) {
  const { today } = useMonth();
  const hasRefunds = trends.some(({ refunded }) => refunded > 0);

  // "Change" is what was spent, against the month or year before.
  function getCells(trend: Trend, before?: Trend) {
    const { received, spent, saved, left, refunded, byType, period } = trend;
    const isOver = today >= period.to;
    return {
      Received: <Amount paise={received} />,
      Bills: <Amount paise={byType.bills} />,
      "Daily needs": <Amount paise={byType.needs} />,
      Wants: <Amount paise={byType.wants} />,
      ...(hasRefunds && { Refunds: <Amount paise={refunded} /> }),
      Spent: <Amount paise={spent} />,
      // Part of a month or year says nothing next to a whole one.
      Change: before && isOver ? formatChange(spent, before.spent) : "–",
      Saved: <Amount paise={saved} />,
      Left: (
        <span className={cn(left < 0 && "text-danger")}>
          <Amount paise={left} />
        </span>
      ),
      "Not spent":
        received > 0
          ? formatPercent(
              Math.min(received, Math.max(0, received - spent)),
              received,
            )
          : "–",
    };
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
        <thead className="text-muted">
          <tr>
            <th scope="col" className="pb-2 text-left font-normal">
              {isYears ? "Year" : "Month"}
            </th>
            {Object.keys(getCells(trends[0])).map((column) => (
              <th key={column} scope="col" className="pb-2 pl-5 font-normal">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trends.map((trend, index) => (
            <tr key={trend.period.from} className="border-t border-border">
              <th scope="row" className="py-2.5 text-left font-medium">
                {getName(trend, isYears)}
                {today >= trend.period.from && today < trend.period.to && (
                  <span className="block font-normal text-muted">so far</span>
                )}
              </th>
              {Object.entries(getCells(trend, trends[index + 1])).map(
                ([column, cell]) => (
                  <td key={column} className="pl-5">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
