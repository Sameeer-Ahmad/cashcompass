import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MoneyOutBars, type Bar } from "@/features/transactions/money-out-bars";
import { getPeriodLabel, getPeriodMonths, type Period } from "@/lib/period";
import { useUserData } from "@/hooks/use-user-data";
import { categoryTypes } from "@/lib/categories";
import {
  addDays,
  countDays,
  formatDay,
  formatMonth,
  formatShortDate,
  formatShortMonth,
  getDayOfMonth,
} from "@/lib/dates";
import { formatChange } from "@/lib/money";
import { getTotals, type Totals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

const maxDayBars = 45;

type PeriodSummaryProps = {
  period: Period;
  transactions: Transaction[];
  today: string;
  onPick: (dateOrMonth: string) => void;
};

export function PeriodSummary({
  period,
  transactions,
  today,
  onPick,
}: PeriodSummaryProps) {
  const { categories } = useUserData();
  const totals = getTotals(transactions, categories);
  const months = getPeriodMonths(period);
  const days = countDays(period.from, period.to);
  const showsDays =
    days <= maxDayBars && (months.length === 1 || !period.byMonth);

  function getDayBars(): Bar[] {
    return Array.from({ length: days }, (_, index) => {
      const date = addDays(period.from, index);
      const day = getDayOfMonth(date);
      const monthLabel = day === 1 || day % 5 === 0 ? String(day) : "";
      const datesLabel = index % 7 === 0 ? formatShortDate(date) : "";
      return {
        id: date,
        title: formatDay(date, today),
        axisLabel: period.byMonth ? monthLabel : datesLabel,
        byType: getTotals(
          transactions.filter((transaction) => transaction.date === date),
          categories,
        ).byType,
      };
    });
  }

  function getMonthBars(): Bar[] {
    const labelEvery = Math.ceil(months.length / 12);
    return months.map((month, index) => ({
      id: month,
      title: formatMonth(month),
      axisLabel: index % labelEvery === 0 ? formatShortMonth(month) : "",
      byType: getTotals(
        transactions.filter((transaction) => transaction.month === month),
        categories,
      ).byType,
    }));
  }

  const hasEarlySalary =
    !period.byMonth &&
    transactions.some(({ date, month }) => !date.startsWith(month));

  return (
    <Card className="grid content-start gap-5">
      <h2 className="sr-only">{getPeriodLabel(period)}</h2>
      <dl className="flex flex-wrap gap-x-3 gap-y-2">
        <Total label="Received" paise={totals.received} />
        <Total label="Spent" paise={totals.spent} />
        <Total label="Saved" paise={totals.saved} />
      </dl>
      {totals.refunded > 0 && (
        <p className="-mt-2 text-xs text-muted tabular-nums">
          <Amount paise={totals.refunded} /> in refunds is already taken off
          what you spent.
        </p>
      )}
      <MoneyOutBars
        title={showsDays ? "Money out each day" : "Money out each month"}
        bars={showsDays ? getDayBars() : getMonthBars()}
        onPick={onPick}
      />
      {hasEarlySalary && (
        <p className="text-xs text-muted">
          A salary paid at the end of a month is shown on the day it arrived.
        </p>
      )}
    </Card>
  );
}

function Total({ label, paise }: { label: string; paise: number }) {
  return (
    <div className="flex-1 basis-1/4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-bold tracking-tight whitespace-nowrap sm:text-base lg:text-xl xl:text-2xl">
        <Amount paise={paise} />
      </dd>
    </div>
  );
}

type PeriodComparisonProps = {
  now: Totals;
  before?: Totals;
  previousPeriod: Period;
  comparedUntil?: string;
};

export function PeriodComparison({
  now,
  before,
  previousPeriod,
  comparedUntil,
}: PeriodComparisonProps) {
  if (!before) return <Skeleton className="h-72" />;

  const { bills, needs, wants } = categoryTypes;
  const rows = [
    { label: "Received", now: now.received, before: before.received },
    { label: "Spent", now: now.spent, before: before.spent },
    { label: bills.label, now: now.byType.bills, before: before.byType.bills },
    { label: needs.label, now: now.byType.needs, before: before.byType.needs },
    { label: wants.label, now: now.byType.wants, before: before.byType.wants },
    { label: "Saved", now: now.saved, before: before.saved },
  ].filter((row) => row.now !== 0 || row.before !== 0);
  const label = getPeriodLabel(previousPeriod);
  const hasNothingBefore = !rows.some((row) => row.before !== 0);

  return (
    <Card>
      <h2 className="text-sm font-semibold">Compared with before</h2>
      {hasNothingBefore ? (
        <p className="mt-1 text-muted">
          There's nothing in {label} to compare with.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-muted">
            {label}
            {comparedUntil &&
              `, counted up to ${formatShortDate(comparedUntil)} to be fair`}
          </p>
          <table className="mt-3 w-full text-right text-sm tabular-nums">
            <thead className="text-muted">
              <tr>
                <th scope="col">
                  <span className="sr-only">Type</span>
                </th>
                <th scope="col" className="py-2 font-normal">
                  Before
                </th>
                <th scope="col" className="py-2 font-normal">
                  Now
                </th>
                <th scope="col" className="py-2 font-normal">
                  Change
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <th scope="row" className="py-2 text-left font-medium">
                    {row.label}
                  </th>
                  <td className="py-2 pl-2 text-muted">
                    <Amount paise={row.before} />
                  </td>
                  <td className="py-2 pl-2 font-semibold">
                    <Amount paise={row.now} />
                  </td>
                  <td className="py-2 pl-2 text-muted">
                    {formatChange(row.now, row.before)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
