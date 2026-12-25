import { Download, Landmark } from "lucide-react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { PeriodPicker } from "@/components/period-picker";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { TransactionColumns } from "@/components/transactions/transaction-row";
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
import { SetAccountDialog } from "@/features/transactions/set-account-dialog";
import { TransactionDay } from "@/features/transactions/transaction-days";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import { useTransactionActions } from "@/features/transactions/use-transaction-actions";
import { useExport } from "@/hooks/use-export";
import { useMonth } from "@/hooks/use-month";
import { usePeriod } from "@/hooks/use-period";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { isActive } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { formatMonth } from "@/lib/dates";
import {
  getComparedUntil,
  getMonthRange,
  getPeriodLabel,
  getPreviousPeriod,
  isInPeriod,
} from "@/lib/period";
import { formatCount } from "@/lib/text";
import { getTotals } from "@/lib/totals";
import { groupByDay, type Transaction } from "@/lib/transactions";

// A year has hundreds of transactions, so older days are shown on request.
const daysAtFirst = 40;

type StartState = {
  accountId: string;
  dates: { from: string; to: string };
} | null;

function TransactionsPage() {
  const { month, today } = useMonth();
  const { categories, accounts } = useUserData();
  const { setAccount } = useTransactionActions();
  const start: StartState = useLocation().state;
  const choice = usePeriod(start?.dates);
  const { period, isOneMonth } = choice;
  const { exportTransactions } = useExport();
  const [filters, setFilters] = useState<Filters>({
    ...noFilters,
    accountId: start?.accountId ?? "",
  });
  const [isSettingAccount, setIsSettingAccount] = useState(false);
  const [showsAllDays, setShowsAllDays] = useState(false);

  const previousPeriod = getPreviousPeriod(period);
  const comparedUntil = getComparedUntil(period, previousPeriod, today);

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
            <div className="flex items-center gap-5">
              {filters.accountId === "none" && accounts.some(isActive) && (
                <Button
                  variant="link"
                  onClick={() => setIsSettingAccount(true)}
                  className="px-0"
                >
                  <Landmark className="size-4" aria-hidden />
                  Set account
                </Button>
              )}
              <Button
                variant="link"
                onClick={() => void exportTransactions(found)}
                className="px-0"
              >
                <Download className="size-4" aria-hidden />
                Download
              </Button>
            </div>
          )}
        </div>
        {isSettingAccount && (
          <SetAccountDialog
            transactions={found}
            onSave={(account) => setAccount(found, account)}
            onClose={() => setIsSettingAccount(false)}
          />
        )}

        {found.length === 0 ? (
          <Card className="grid justify-items-center gap-4 py-12 text-center">
            <p className="font-medium">Nothing matches your search</p>
            <Button variant="secondary" onClick={() => setFilters(noFilters)}>
              Clear search and filters
            </Button>
          </Card>
        ) : (
          <Card className="grid grid-cols-1 px-2 py-2 md:px-4 md:py-3">
            <TransactionColumns />
            {shownDays.map(([date, transactions]) => (
              <TransactionDay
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
        description="Everything you spent, saved, received or moved, day by day."
        action={<PeriodPicker choice={choice} />}
      />
      {renderContent()}
    </>
  );
}

function LoadingTransactions() {
  return (
    <output className="grid gap-4">
      <span className="sr-only">Loading your transactions</span>
      <Skeleton className="h-52" />
      <Skeleton className="h-11" />
      <Skeleton className="h-80" />
    </output>
  );
}

export { TransactionsPage as Component };
