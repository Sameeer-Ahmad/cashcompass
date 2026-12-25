import { Landmark } from "lucide-react";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { BalanceTrend } from "@/features/reports/balance-trend";
import { ByAccount } from "@/features/reports/by-account";
import { useAccountTransactions } from "@/hooks/use-account-transactions";
import type { PeriodChoice } from "@/hooks/use-period";
import { useUserData } from "@/hooks/use-user-data";
import { getMonth } from "@/lib/dates";
import { filterByPeriod } from "@/lib/period";

type AccountReportsProps = {
  choice: PeriodChoice;
  accountId: string;
};

export function AccountReports({ choice, accountId }: AccountReportsProps) {
  const { accounts } = useUserData();
  const { period } = choice;
  const list = useAccountTransactions(getMonth(period.from));
  const picked = accountId
    ? accounts.filter(({ id }) => id === accountId)
    : accounts;

  if (accounts.length === 0)
    return (
      <Card>
        <EmptyState
          icon={Landmark}
          title="See how your balances change"
          description="Add your bank accounts, cash, wallets and cards. Then you'll see what each one received and spent, and its balance over time."
          action={<TextLink to="/accounts">Go to Bank & cash</TextLink>}
        />
      </Card>
    );

  if (list.status === "error") return <TransactionsError />;
  if (list.status === "loading")
    return (
      <output className="grid gap-6">
        <span className="sr-only">Loading your accounts</span>
        <Skeleton className="h-96" />
        <Skeleton className="h-60" />
      </output>
    );

  const { transactions } = list;
  return (
    <>
      {picked.length > 0 && (
        <Card>
          <SectionTitle>How your balance changed</SectionTitle>
          <BalanceTrend
            accounts={picked}
            transactions={transactions}
            period={period}
          />
        </Card>
      )}
      <Card>
        <SectionTitle>In and out of each account</SectionTitle>
        <p className="-mt-3 mb-4 text-sm text-muted">
          Money you moved between your own accounts isn't counted. Pick an
          account to see its transactions.
        </p>
        <ByAccount
          accounts={picked}
          choice={choice}
          transactions={filterByPeriod(transactions, period)}
          accountId={accountId}
        />
      </Card>
    </>
  );
}
