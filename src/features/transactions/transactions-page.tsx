import { Download } from "lucide-react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { PageHeader } from "@/components/layout/page-header";
import { PeriodPicker } from "@/components/period-picker";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  filterTransactions,
  noFilters,
  type Filters,
} from "@/features/transactions/filters";
import {
  PeriodComparison,
  PeriodSummary,
} from "@/features/transactions/period-summary";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import { useExport } from "@/hooks/use-export";
import { useMonth } from "@/hooks/use-month";
import { usePeriod } from "@/hooks/use-period";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import { formatDay, formatMonth } from "@/lib/dates";
import {
  getComparedUntil,
  getMonthRange,
  getPeriodLabel,
  getPreviousPeriod,
  isInPeriod,
} from "@/lib/period";
import { formatCount } from "@/lib/text";
import { getTotals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

// A year has hundreds of transactions, so older days are shown on request.
const daysAtFirst = 40;

function groupByDay(transactions: Transaction[]) {
  const days = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const day = days.get(transaction.date);
    if (day) day.push(transaction);
    else days.set(transaction.date, [transaction]);
  }
  return [...days];
}

function TransactionsPage() {
  const { month, today } = useMonth();
  const { categories } = useUserData();
  const choice = usePeriod();
  const { period, isOneMonth } = choice;
  const { exportTransactions } = useExport();
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [showsAllDays, setShowsAllDays] = useState(false);

  const previousPeriod = getPreviousPeriod(period);
  const comparedUntil = getComparedUntil(period, today);

  const list = useTransactions(getMonthRange(period));
  const previousList = useTransactions(
    isOneMonth ? null : getMonthRange(previousPeriod),
  );

  function renderContent() {
    if (list.status === "loading") return <LoadingTransactions />;
    if (list.status === "error") return <TransactionsError />;

    const transactions = list.transactions.filter((transaction) =>
      isInPeriod(transaction, period),
    );
    if (transactions.length === 0)
      return isOneMonth ? (
        <EmptyMonth />
      ) : (
        <Card className="grid justify-items-center gap-4 py-12 text-center">
          <p className="font-medium">Nothing in {getPeriodLabel(period)}</p>
          <Button
            variant="secondary"
            onClick={() => choice.setPeriodId("month")}
          >
            Back to {formatMonth(month)}
          </Button>
        </Card>
      );

    const found = filterTransactions(transactions, filters, categories);
    const days = groupByDay(found);
    const shownDays = showsAllDays ? days : days.slice(0, daysAtFirst);

    function goTo(dateOrMonth: string) {
      const isPicked = ({ date, month }: Transaction) =>
        dateOrMonth.length === 7 ? month === dateOrMonth : date === dateOrMonth;

      // The bars show everything, so the day may be filtered out of the list.
      flushSync(() => {
        if (!found.some(isPicked)) setFilters(noFilters);
        setShowsAllDays(true);
      });
      const date = (found.find(isPicked) ?? transactions.find(isPicked))?.date;
      const heading = document.getElementById(`day-${date}`);
      heading?.scrollIntoView({ block: "start" });
      heading?.focus({ preventScroll: true });
    }

    const previousTransactions =
      previousList.status === "ready"
        ? previousList.transactions.filter(
            (transaction) =>
              isInPeriod(transaction, previousPeriod) &&
              (!comparedUntil || transaction.date <= comparedUntil),
          )
        : undefined;

    return (
      <>
        <div className={cn("grid gap-4", !isOneMonth && "lg:grid-cols-2")}>
          <PeriodSummary
            period={period}
            transactions={transactions}
            today={today}
            onPick={goTo}
          />
          {!isOneMonth && previousList.status !== "error" && (
            <PeriodComparison
              now={getTotals(transactions, categories)}
              before={
                previousTransactions &&
                getTotals(previousTransactions, categories)
              }
              previousPeriod={previousPeriod}
              comparedUntil={comparedUntil}
            />
          )}
        </div>

        <TransactionFilters filters={filters} onChange={setFilters} />
        <div className="-my-3 flex min-h-11 items-center justify-between gap-3">
          <output className="text-sm text-muted">
            {formatCount(found.length, "transaction")}
          </output>
          {found.length > 0 && (
            <Button
              variant="link"
              onClick={() => exportTransactions(found)}
              className="px-0"
            >
              <Download className="size-4" aria-hidden />
              Download
            </Button>
          )}
        </div>

        {found.length === 0 ? (
          <Card className="grid justify-items-center gap-4 py-12 text-center">
            <p className="font-medium">Nothing matches your search</p>
            <Button variant="secondary" onClick={() => setFilters(noFilters)}>
              Clear search and filters
            </Button>
          </Card>
        ) : (
          <Card className="grid grid-cols-1 px-2 py-2 md:px-4 md:py-3">
            <div
              aria-hidden
              className="flex items-center gap-3 px-2 py-2 pr-13 text-sm text-muted max-lg:hidden"
            >
              <span className="w-29">Date</span>
              <span className="flex-1">Category</span>
              <span className="w-36">Paid with</span>
              <span className="w-32 text-right">Amount</span>
            </div>
            {shownDays.map(([date, transactions]) => (
              <Day
                key={date}
                date={date}
                today={today}
                transactions={transactions}
              />
            ))}
            {shownDays.length < days.length && (
              <Button variant="link" onClick={() => setShowsAllDays(true)}>
                Show{" "}
                {formatCount(days.length - shownDays.length, "earlier day")}
              </Button>
            )}
          </Card>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        action={<PeriodPicker choice={choice} />}
      />
      {renderContent()}
    </>
  );
}

function Day({
  date,
  today,
  transactions,
}: {
  date: string;
  today: string;
  transactions: Transaction[];
}) {
  const { categories } = useUserData();
  const { received, spent, saved } = getTotals(transactions, categories);
  const out = spent + saved;

  return (
    <section
      aria-labelledby={`day-${date}`}
      className="border-border border-t py-1 max-lg:first-of-type:border-t-0 lg:grid lg:grid-cols-[8rem_1fr]"
    >
      <div className="flex items-baseline justify-between gap-3 px-2 pt-2 lg:block lg:pt-5">
        <h2
          id={`day-${date}`}
          tabIndex={-1}
          className="scroll-mt-20 text-sm font-semibold outline-none"
        >
          {formatDay(date, today)}
        </h2>
        {transactions.length > 1 && (
          <p className="flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
            {received > 0 && (
              <span>
                <Amount paise={received} exact /> in
              </span>
            )}
            {out > 0 && (
              <span>
                <Amount paise={out} exact /> out
              </span>
            )}
          </p>
        )}
      </div>
      <ul className="min-w-0">
        {transactions.map((transaction) => (
          <TransactionRow key={transaction.id} transaction={transaction} />
        ))}
      </ul>
    </section>
  );
}

function LoadingTransactions() {
  return (
    <output className="grid gap-4">
      <span className="sr-only">Loading transactions</span>
      <Skeleton className="h-52" />
      <Skeleton className="h-11" />
      <Skeleton className="h-80" />
    </output>
  );
}

export { TransactionsPage as Component };
