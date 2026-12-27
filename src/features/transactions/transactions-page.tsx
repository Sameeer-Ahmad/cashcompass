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
import { ActionBar } from "@/components/ui/action-bar";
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
  // Starts with the tick boxes to set an account.
  isPicking?: boolean;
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
  const [wantsToPick, setWantsToPick] = useState(start?.isPicking ?? false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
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
    const showsWithoutAccount = filters.accountId === "none";
    const canSetAccount = accounts.some(isActive);
    const isPicking = wantsToPick && showsWithoutAccount && canSetAccount;
    const [firstDay] = accounts
      .map(({ openingDate }) => openingDate)
      .toSorted();
    // Older ones don't change a balance, so they only count when asked for.
    const withoutAccount = showsWithoutAccount
      ? found
      : filterTransactions(
          found,
          { ...noFilters, accountId: "none" },
          categories,
        ).filter(({ date }) => date >= firstDay);
    // Only what's still in the list, so a hidden one never changes.
    const picked = found.filter(({ id }) => pickedIds.includes(id));
    const isAllPicked = picked.length === found.length;

    function pickAll() {
      setPickedIds(isAllPicked ? [] : found.map(({ id }) => id));
      setShowsAllDays(true);
    }

    function togglePicked(id: string) {
      setPickedIds((ids) =>
        ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
      );
    }

    function startPicking() {
      setFilters({ ...filters, accountId: "none" });
      setWantsToPick(true);
    }

    function stopPicking() {
      setFilters({ ...filters, accountId: "" });
      setWantsToPick(false);
      setPickedIds([]);
    }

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

        <TransactionFilters
          filters={filters}
          isPicking={isPicking}
          onChange={setFilters}
        />
        <div className="-my-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
          <output className="text-sm text-muted">
            {isPicking
              ? `Showing only the ${found.length} without an account`
              : formatCount(found.length, "transaction")}
          </output>
          {found.length > 0 && (
            <div className="flex items-center gap-5">
              {isPicking ? (
                <>
                  <Button variant="link" onClick={pickAll} className="px-0">
                    {isAllPicked ? "Untick all" : "Select all"}
                  </Button>
                  <Button variant="link" onClick={stopPicking} className="px-0">
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  {canSetAccount && withoutAccount.length > 0 && (
                    <Button
                      variant="link"
                      onClick={startPicking}
                      className="px-0"
                    >
                      <Landmark className="size-4" aria-hidden />
                      {withoutAccount.length}{" "}
                      {withoutAccount.length === 1 ? "needs" : "need"} an
                      account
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
                </>
              )}
            </div>
          )}
        </div>
        {isSettingAccount && (
          <SetAccountDialog
            transactions={picked}
            onSave={(account) => {
              setAccount(picked, account);
              if (isAllPicked) stopPicking();
            }}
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
          <div className="flex flex-col gap-4">
            <Card className="grid grid-cols-1 px-2 py-2 md:px-4 md:py-3">
              <TransactionColumns />
              {shownDays.map(([date, transactions]) => (
                <TransactionDay
                  key={date}
                  date={date}
                  today={today}
                  transactions={transactions}
                  pickedIds={isPicking ? pickedIds : undefined}
                  onPick={togglePicked}
                />
              ))}
              {shownDays.length < days.length && (
                <Button variant="link" onClick={() => setShowsAllDays(true)}>
                  Show{" "}
                  {formatCount(days.length - shownDays.length, "earlier day")}
                </Button>
              )}
            </Card>
            {isPicking && (
              <ActionBar
                label="Choose account"
                disabled={picked.length === 0}
                onAction={() => setIsSettingAccount(true)}
              >
                {picked.length === 0
                  ? "Nothing ticked"
                  : `${picked.length} ticked`}
              </ActionBar>
            )}
          </div>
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
