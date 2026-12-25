import { SpendingRing } from "@/components/charts/spending-ring";
import { PageHeader } from "@/components/layout/page-header";
import { PeriodPicker } from "@/components/period-picker";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { BiggestSpends } from "@/features/reports/biggest-spends";
import { CategoryChanges } from "@/features/reports/category-changes";
import { MonthByMonth } from "@/features/reports/month-by-month";
import { SpendingPace } from "@/features/reports/spending-pace";
import { useMonth } from "@/hooks/use-month";
import { usePeriod } from "@/hooks/use-period";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import { addMonths, getWeekdayName } from "@/lib/dates";
import {
  getComparedUntil,
  getMonthRange,
  getPeriodLabel,
  getPreviousPeriod,
  isInPeriod,
} from "@/lib/period";
import {
  getAveragePerDay,
  getBiggestWeekday,
  getRunningTotals,
} from "@/lib/reports";
import { getTotals } from "@/lib/totals";

function ReportsPage() {
  const { month, today } = useMonth();
  const { categories } = useUserData();
  const choice = usePeriod();
  const { period, isOneMonth } = choice;
  const previousPeriod = getPreviousPeriod(period);

  // Both periods are next to each other, so they load as one list.
  const list = useTransactions({
    from: getMonthRange(previousPeriod).from,
    to: getMonthRange(period).to,
  });

  function renderPeriod() {
    if (list.status === "error") return <TransactionsError />;
    if (list.status === "loading")
      return (
        <output>
          <span className="sr-only">Loading your reports</span>
          <Skeleton className="h-96" />
        </output>
      );

    const { from, to } = getMonthRange(period);
    const transactions = list.transactions.filter(
      (transaction) =>
        transaction.month >= from &&
        transaction.month <= to &&
        isInPeriod(transaction, period),
    );
    if (transactions.length === 0)
      return isOneMonth ? (
        <EmptyMonth />
      ) : (
        <Card className="py-12 text-center font-medium">
          Nothing in {getPeriodLabel(period)}
        </Card>
      );

    const previousRange = getMonthRange(previousPeriod);
    const previousTransactions = list.transactions.filter(
      (transaction) =>
        transaction.month <= previousRange.to &&
        isInPeriod(transaction, previousPeriod),
    );
    const comparedUntil = getComparedUntil(period, today);
    const totals = getTotals(transactions, categories);
    const average = getAveragePerDay(
      totals.spent,
      period.from,
      period.to,
      today,
    );
    const weekday = getBiggestWeekday(
      list.transactions,
      categories,
      today < period.to ? today : period.to,
    );

    return (
      <>
        <Card className="grid gap-5 tabular-nums">
          <h2 className="sr-only">{getPeriodLabel(period)}</h2>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Total label="Received" paise={totals.received} />
            <Total label="Spent" paise={totals.spent} />
            <Total label="Saved" paise={totals.saved} />
            <Total label="Left" paise={totals.left} isBad={totals.left < 0} />
          </dl>
          {totals.refunded > 0 && (
            <p className="-mt-2 text-sm text-muted">
              <Amount paise={totals.refunded} /> in refunds is already taken off
              what you spent.
            </p>
          )}
          <dl className="grid gap-x-4 gap-y-3 border-t border-border pt-5 text-sm sm:grid-cols-2">
            {average !== undefined && (
              <div>
                <dt className="text-muted">Spent on an average day</dt>
                <dd className="text-base font-semibold">
                  <Amount paise={average} />
                </dd>
              </div>
            )}
            <div>
              <dt className="text-muted">
                Biggest day of the week, without bills
              </dt>
              <dd className="text-base font-semibold">
                {weekday ? (
                  <>
                    {getWeekdayName(weekday.weekday)},{" "}
                    <Amount paise={weekday.average} /> on average
                  </>
                ) : (
                  "Shown after four weeks of spending"
                )}
              </dd>
            </div>
          </dl>
        </Card>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="flex flex-col">
            <SectionTitle>Where your money went</SectionTitle>
            <div className="my-auto">
              <SpendingRing totals={totals} />
            </div>
          </Card>
          <Card>
            <SectionTitle>Biggest spends</SectionTitle>
            <BiggestSpends transactions={transactions} />
          </Card>
        </div>
        {isOneMonth && (
          <Card>
            <SectionTitle>Spending so far</SectionTitle>
            <SpendingPace
              month={month}
              now={getRunningTotals(transactions, categories, month, today)}
              before={getRunningTotals(
                previousTransactions,
                categories,
                addMonths(month, -1),
                today,
              )}
            />
          </Card>
        )}
        <Card>
          <SectionTitle>
            {`Compared with ${getPeriodLabel(previousPeriod)}`}
          </SectionTitle>
          <CategoryChanges
            now={transactions}
            before={previousTransactions.filter(
              ({ date }) => !comparedUntil || date <= comparedUntil,
            )}
            comparedUntil={comparedUntil}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Where your money went, and how it compares with before."
        action={<PeriodPicker choice={choice} />}
      />
      {renderPeriod()}
      <Card>
        <MonthByMonth />
      </Card>
    </>
  );
}

function Total({
  label,
  paise,
  isBad = false,
}: {
  label: string;
  paise: number;
  isBad?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={cn(
          "text-xl font-bold tracking-tight wrap-anywhere proportional-nums lg:text-2xl xl:text-3xl",
          isBad && "text-danger",
        )}
      >
        <Amount paise={paise} />
      </dd>
    </div>
  );
}

export { ReportsPage as Component };
