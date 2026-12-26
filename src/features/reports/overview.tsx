import { SpendingRing } from "@/components/charts/spending-ring";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { BiggestSpends } from "@/features/reports/biggest-spends";
import { Comparison } from "@/features/reports/comparison";
import { InsightList } from "@/features/reports/insight-list";
import { SpendingCalendar } from "@/features/reports/spending-calendar";
import { SpendingPace } from "@/features/reports/spending-pace";
import { useAmounts } from "@/hooks/use-amounts";
import { useMonth } from "@/hooks/use-month";
import type { PeriodChoice } from "@/hooks/use-period";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import { addMonths } from "@/lib/dates";
import { getInsights } from "@/lib/insights";
import {
  filterByPeriod,
  getMonthRange,
  getPeriodLabel,
  getPreviousPeriod,
} from "@/lib/period";
import {
  filterByAccount,
  getAverageDays,
  getEverydaySpending,
  getRunningTotals,
} from "@/lib/reports";
import { getTotals } from "@/lib/totals";

type OverviewProps = {
  choice: PeriodChoice;
  accountId: string;
};

export function Overview({ choice, accountId }: OverviewProps) {
  const { month, today } = useMonth();
  const { categories, accounts } = useUserData();
  const { formatAmount } = useAmounts();
  const { period, isOneMonth } = choice;
  const previousPeriod = getPreviousPeriod(period);

  // Both periods are next to each other, so they load as one list.
  const list = useTransactions({
    from: getMonthRange(previousPeriod).from,
    to: getMonthRange(period).to,
  });

  if (list.status === "error") return <TransactionsError />;
  if (list.status === "loading")
    return (
      <output>
        <span className="sr-only">Loading your reports</span>
        <Skeleton className="h-96" />
      </output>
    );

  const recent = filterByAccount(list.transactions, accountId);
  const transactions = filterByPeriod(recent, period);
  if (transactions.length === 0)
    return isOneMonth && !accountId ? (
      <EmptyMonth />
    ) : (
      <Card className="py-12 text-center font-medium">
        Nothing in {getPeriodLabel(period)}
        {accountId && " for this account"}
      </Card>
    );

  const totals = getTotals(transactions, categories);
  const insights = getInsights({
    period,
    transactions,
    recent,
    categories,
    accounts,
    today,
    formatAmount,
  });

  return (
    <>
      <Card className="grid gap-5 tabular-nums">
        <h2 className="sr-only">{getPeriodLabel(period)}</h2>
        <dl className="flex flex-wrap gap-4">
          <Total label="Received" paise={totals.received} />
          <Total label="Spent" paise={totals.spent} />
          <Total label="Saved" paise={totals.saved} />
          <Total label="Left" paise={totals.left} isBad={totals.left < 0} />
        </dl>
        {totals.refunded > 0 && (
          <p className="text-sm text-muted">
            You paid <Amount paise={totals.spent + totals.refunded} />, and{" "}
            <Amount paise={totals.refunded} /> came back as refunds.
          </p>
        )}
      </Card>
      {insights.length > 0 && (
        <Card>
          <SectionTitle>What stands out</SectionTitle>
          <InsightList insights={insights} />
        </Card>
      )}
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
              filterByPeriod(recent, previousPeriod),
              categories,
              addMonths(month, -1),
              today,
            )}
          />
        </Card>
      )}
      {isOneMonth && (
        <SpendingCalendar
          key={month + accountId}
          month={month}
          days={getEverydaySpending(transactions, categories)}
          averageDay={getAverageDays(
            getEverydaySpending(recent, categories),
            today < period.to ? today : period.to,
          )}
        />
      )}
      <Comparison
        period={period}
        transactions={transactions}
        recent={recent}
        accountId={accountId}
      />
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
    <div className="flex-1 basis-2/5 lg:basis-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={cn(
          "text-xl font-bold tracking-tight whitespace-nowrap proportional-nums lg:text-2xl xl:text-3xl",
          isBad && "text-danger",
        )}
      >
        <Amount paise={paise} />
      </dd>
    </div>
  );
}
