import { useState } from "react";
import { Amount } from "@/components/ui/amount";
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
  listMonths,
} from "@/lib/dates";
import { formatPercent, formatShortRupees } from "@/lib/money";
import { getMonthTrends, type MonthTrend } from "@/lib/reports";
import { getTryAgainText } from "@/lib/text";

const series = [
  { key: "received", label: "Received", className: "bg-chart-received" },
  { key: "spent", label: "Spent", className: "bg-foreground" },
  { key: "saved", label: "Saved", className: "bg-brand" },
] as const;

export function MonthByMonth() {
  const { month } = useMonth();
  const { categories } = useUserData();
  const [count, setCount] = useState<"6" | "12">("6");
  // Always loads the 12 months, so switching between them is instant.
  const list = useTransactions({ from: addMonths(month, -11), to: month });

  function renderContent() {
    if (list.status === "loading") return <Skeleton className="h-64" />;
    if (list.status === "error")
      return (
        <p className="text-muted">
          We couldn't load these months. {getTryAgainText()}
        </p>
      );

    const trends = getMonthTrends(
      list.transactions,
      categories,
      listMonths(addMonths(month, 1 - Number(count)), month),
    );
    if (trends.length === 0)
      return <p className="text-muted">Nothing in these months yet.</p>;
    return (
      <>
        <TrendBars trends={trends} />
        <TrendTable trends={trends.toReversed()} />
      </>
    );
  }

  return (
    <>
      <SectionTitle
        action={
          <Segments
            label="How many months"
            options={{ "6": "6 months", "12": "12 months" }}
            value={count}
            onChange={setCount}
          />
        }
      >
        Month by month
      </SectionTitle>
      {renderContent()}
    </>
  );
}

// Round steps for the lines, so the top one is just above the highest bar.
function getAxisTop(highest: number) {
  const size = 10 ** Math.floor(Math.log10(highest));
  return [1, 2, 4, 5, 10].map((step) => step * size).find((t) => t >= highest)!;
}

// Hidden from screen readers, because the table below has the same numbers.
function TrendBars({ trends }: { trends: MonthTrend[] }) {
  const { isHidden } = useAmounts();
  const [activeMonth, setActiveMonth] = useState<string>();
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
  const active = trends.find(({ month }) => month === activeMonth);

  return (
    <div
      aria-hidden
      onPointerLeave={() => setActiveMonth(undefined)}
      className="tabular-nums"
    >
      <div className="flex min-h-6 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
        {active && (
          <span className="font-semibold text-foreground">
            {formatMonth(active.month)}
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
          {trends.map((trend) => (
            <div
              key={trend.month}
              onPointerEnter={() => setActiveMonth(trend.month)}
              onPointerDown={() => setActiveMonth(trend.month)}
              className={cn(
                "flex h-full flex-1 items-end justify-center gap-0.5 px-0.5 transition-opacity",
                activeMonth && activeMonth !== trend.month && "opacity-40",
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
          ))}
        </div>
      </div>
      <div
        className={cn("mt-1.5 flex text-xs text-muted", !isHidden && "pl-12")}
      >
        {trends.map(({ month }) => (
          <span key={month} className="flex-1 text-center">
            {formatShortMonth(month)}
          </span>
        ))}
      </div>
    </div>
  );
}

function TrendTable({ trends }: { trends: MonthTrend[] }) {
  const { thisMonth } = useMonth();
  const columns = [
    "Received",
    "Bills",
    "Daily needs",
    "Wants",
    "Spent",
    "Saved",
    "Left",
    "Not spent",
  ];

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
        <thead className="text-muted">
          <tr>
            <th scope="col" className="pb-2 text-left font-normal">
              Month
            </th>
            {columns.map((column) => (
              <th key={column} scope="col" className="pb-2 pl-5 font-normal">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trends.map(({ month, received, spent, saved, left, byType }) => (
            <tr key={month} className="border-t border-border">
              <th scope="row" className="py-2.5 text-left font-medium">
                {formatMonth(month)}
                {month === thisMonth && (
                  <span className="block font-normal text-muted">so far</span>
                )}
              </th>
              {[
                received,
                byType.bills,
                byType.needs,
                byType.wants,
                spent,
                saved,
                left,
              ].map((paise, index) => (
                <td
                  key={columns[index]}
                  className={cn(
                    "pl-5",
                    // Below zero in the others is money that came back.
                    columns[index] === "Left" && paise < 0 && "text-danger",
                  )}
                >
                  <Amount paise={paise} />
                </td>
              ))}
              <td className="pl-5">
                {received > 0
                  ? formatPercent(
                      Math.min(received, Math.max(0, received - spent)),
                      received,
                    )
                  : "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
