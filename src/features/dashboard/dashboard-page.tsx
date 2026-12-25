import { SpendingRing } from "@/components/charts/spending-ring";
import { PageHeader } from "@/components/layout/page-header";
import { PlanLines } from "@/components/plan/plan-lines";
import { TipList } from "@/components/plan/tip-list";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { BillsReminder } from "@/features/dashboard/bills-reminder";
import { MoneyLeft } from "@/features/dashboard/money-left";
import { ScheduledReminder } from "@/features/dashboard/scheduled-reminder";
import { useMonth } from "@/hooks/use-month";
import { useMonthOverview } from "@/hooks/use-month-overview";
import { useUserData } from "@/hooks/use-user-data";
import { formatDay } from "@/lib/dates";

const latestCount = 6;

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
    }).format(),
  );
  if (hour >= 4 && hour < 12) return "Good morning";
  return hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
}

function DashboardPage() {
  const { month, today, thisMonth, monthSearch } = useMonth();
  const { profile } = useUserData();
  const overview = useMonthOverview();
  const [firstName] = profile.name.split(" ");

  function renderContent() {
    if (overview.status === "loading") return <LoadingDashboard />;
    if (overview.status === "error") return <TransactionsError />;

    const { transactions, totals, plan, tips } = overview;
    if (transactions.length === 0)
      return (
        <>
          <EmptyMonth />
          {month === thisMonth && (
            <>
              <BillsReminder />
              <ScheduledReminder />
            </>
          )}
        </>
      );

    return (
      <>
        <MoneyLeft totals={totals} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:*:last:odd:col-span-2">
          {month === thisMonth && (
            <Card>
              <SectionTitle>For you</SectionTitle>
              <div className="grid gap-5">
                <BillsReminder />
                <ScheduledReminder />
                <TipList tips={tips.slice(0, 2)} />
              </div>
            </Card>
          )}
          <Card className="flex flex-col">
            <SectionTitle
              action={
                <TextLink to={`/reports${monthSearch}`}>See reports</TextLink>
              }
            >
              Where your money went
            </SectionTitle>
            <div className="my-auto">
              <SpendingRing totals={totals} />
            </div>
          </Card>
          {plan && (
            <Card>
              <SectionTitle
                action={
                  <TextLink to={`/budgets${monthSearch}`}>
                    See or change
                  </TextLink>
                }
              >
                Your targets
              </SectionTitle>
              <PlanLines plan={plan} />
            </Card>
          )}
          <Card>
            <SectionTitle
              action={
                <TextLink to={`/transactions${monthSearch}`}>See all</TextLink>
              }
            >
              Latest
            </SectionTitle>
            <ul className="-mx-2 -mb-2">
              {transactions.slice(0, latestCount).map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  day={formatDay(transaction.date, today)}
                />
              ))}
            </ul>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`${getGreeting()}, ${firstName}`}
        pageName="Dashboard"
        description="How much you have left to spend, and where the rest went."
      />
      {renderContent()}
    </>
  );
}

function LoadingDashboard() {
  return (
    <output className="grid gap-6">
      <span className="sr-only">Loading your month</span>
      <Skeleton className="h-64" />
      <Skeleton className="h-96" />
    </output>
  );
}

export { DashboardPage as Component };
