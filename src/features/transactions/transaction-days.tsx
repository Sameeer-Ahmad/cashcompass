import { TransactionRow } from "@/components/transactions/transaction-row";
import { Amount } from "@/components/ui/amount";
import { useUserData } from "@/hooks/use-user-data";
import { getBalanceChange } from "@/lib/accounts";
import { formatDay } from "@/lib/dates";
import { getTotals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

type DayProps = {
  date: string;
  today: string;
  transactions: Transaction[];
  // On an account's own page, what goes in and out of that account.
  accountId?: string;
  // With tick boxes, to choose some of them.
  pickedIds?: string[];
  onPick?: (id: string) => void;
};

export function TransactionDay({
  date,
  today,
  transactions,
  accountId,
  pickedIds,
  onPick,
}: DayProps) {
  const { categories } = useUserData();

  function getMoney() {
    if (accountId) {
      const changes = transactions.map((transaction) =>
        getBalanceChange(transaction, accountId),
      );
      const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
      return {
        moneyIn: sum(changes.filter((change) => change > 0)),
        out: -sum(changes.filter((change) => change < 0)),
      };
    }
    const { received, spent, saved } = getTotals(transactions, categories);
    return { moneyIn: received, out: spent + saved };
  }

  const { moneyIn, out } = getMoney();

  return (
    <section
      aria-labelledby={`day-${date}`}
      className="border-border border-t py-1 max-xl:first-of-type:border-t-0 xl:grid xl:grid-cols-[8rem_1fr]"
    >
      <div className="flex items-baseline justify-between gap-3 px-2 pt-2 xl:h-14 xl:flex-col xl:items-start xl:justify-center xl:gap-0 xl:pt-0">
        <h2
          id={`day-${date}`}
          tabIndex={-1}
          className="scroll-mt-20 text-sm font-semibold outline-none"
        >
          {formatDay(date, today)}
        </h2>
        {transactions.length > 1 && (
          <p className="flex flex-wrap gap-x-3 text-xs text-muted tabular-nums">
            {moneyIn > 0 && (
              <span>
                <Amount paise={moneyIn} exact /> in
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
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            accountId={accountId}
            isPicked={pickedIds?.includes(transaction.id)}
            onPick={onPick}
          />
        ))}
      </ul>
    </section>
  );
}
