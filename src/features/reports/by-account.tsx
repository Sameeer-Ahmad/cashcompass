import { ChevronRight, CircleDashed } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AccountBadge } from "@/components/account-badge";
import { Amount } from "@/components/ui/amount";
import { IconBadge } from "@/components/ui/icon-badge";
import type { PeriodChoice } from "@/hooks/use-period";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";
import { isActive, type Account } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { filterByAccount } from "@/lib/reports";
import { getTotals, hasMoney, type Totals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

type ByAccountProps = {
  accounts: Account[];
  choice: PeriodChoice;
  transactions: Transaction[];
  // The picked account, "none", or "" for everything.
  accountId: string;
};

const columnsClass =
  "grid gap-x-3 gap-y-2 lg:grid-cols-[minmax(0,1fr)_repeat(3,8rem)_1rem]";

export function ByAccount({
  accounts,
  choice,
  transactions,
  accountId,
}: ByAccountProps) {
  const { monthSearch } = useMonth();
  const { categories } = useUserData();
  const { period, isOneMonth } = choice;
  const getOwn = (accountId: string) =>
    getTotals(filterByAccount(transactions, accountId), categories);

  const rows = accounts
    .map((account) => ({ account, totals: getOwn(account.id) }))
    .filter(({ account, totals }) => isActive(account) || hasMoney(totals));
  const withoutAccount = getOwn("none");
  const hasOther =
    (!accountId || accountId === "none") && hasMoney(withoutAccount);
  const history = { from: period.from, to: period.to };

  if (rows.length === 0 && !hasOther)
    return (
      <p className="text-muted">
        {accountId === "none"
          ? "Everything in this period has an account."
          : "Nothing in this period."}
      </p>
    );

  return (
    <div className="tabular-nums">
      <div
        aria-hidden
        className={cn(columnsClass, "pb-2 text-xs text-muted max-lg:hidden")}
      >
        <span>Account</span>
        <span className="text-right">Received</span>
        <span className="text-right">Spent</span>
        <span className="text-right">Saved</span>
      </div>
      <ul className="divide-y divide-border border-t border-border">
        {rows.map(({ account, totals }) => (
          <Row
            key={account.id}
            name={account.name}
            badge={<AccountBadge account={account} />}
            totals={totals}
            to={
              isOneMonth
                ? `/accounts/${account.id}${monthSearch}`
                : "/transactions"
            }
            state={{ accountId: account.id, dates: history }}
          />
        ))}
        {hasOther && (
          <Row
            name="Account not chosen"
            badge={
              <IconBadge
                icon={CircleDashed}
                className="bg-foreground/10 text-foreground"
              />
            }
            totals={withoutAccount}
            to="/transactions"
            state={{ accountId: "none", dates: history }}
          />
        )}
      </ul>
      {!accountId && (
        <div className={cn(columnsClass, "border-t border-border-strong pt-3")}>
          <span className="font-semibold">Everything</span>
          <Amounts
            totals={getTotals(transactions, categories)}
            className="font-semibold"
          />
        </div>
      )}
    </div>
  );
}

type RowProps = {
  name: string;
  badge: ReactNode;
  totals: Totals;
  to: string;
  state: object;
};

function Row({ name, badge, totals, to, state }: RowProps) {
  return (
    <li>
      <Link
        to={to}
        state={state}
        className={cn(
          columnsClass,
          "-mx-2 items-center rounded-lg px-2 py-3 hover:bg-foreground/5",
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          {badge}
          <span className="min-w-0 flex-1 wrap-anywhere font-medium">
            {name}
          </span>
          <ChevronRight className="size-4 text-muted lg:hidden" aria-hidden />
        </span>
        <Amounts totals={totals} />
        <ChevronRight className="size-4 text-muted max-lg:hidden" aria-hidden />
      </Link>
    </li>
  );
}

function Amounts({
  totals,
  className,
}: {
  totals: Totals;
  className?: string;
}) {
  const amounts = (["received", "spent", "saved"] as const).map((name) => (
    <span
      key={name}
      className={cn("flex-1 basis-1/4 lg:text-right", className)}
    >
      <span className="block text-xs font-normal text-muted capitalize lg:sr-only">
        {name}
      </span>{" "}
      <span className="whitespace-nowrap">
        <Amount paise={totals[name]} />
      </span>
    </span>
  ));
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-2 lg:contents">
      {amounts}
    </span>
  );
}
