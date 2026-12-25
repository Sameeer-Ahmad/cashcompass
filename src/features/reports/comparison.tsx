import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Segments } from "@/components/ui/segments";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryChanges } from "@/features/reports/category-changes";
import { useMonth } from "@/hooks/use-month";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { formatShortDate } from "@/lib/dates";
import { formatChange } from "@/lib/money";
import {
  filterByPeriod,
  getComparedUntil,
  getMonthRange,
  getPeriodLabel,
  getPreviousPeriod,
  getYearBefore,
  type Period,
} from "@/lib/period";
import { filterByAccount } from "@/lib/reports";
import { getTryAgainText } from "@/lib/text";
import { getTotals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

type ComparisonProps = {
  period: Period;
  transactions: Transaction[];
  recent: Transaction[];
  accountId: string;
};

export function Comparison({
  period,
  transactions,
  recent,
  accountId,
}: ComparisonProps) {
  const { today } = useMonth();
  const { categories } = useUserData();
  const [choice, setChoice] = useState<"before" | "year">("before");
  const previousPeriod = getPreviousPeriod(period);
  const yearBefore = getYearBefore(period);
  const hasChoice = yearBefore.from !== previousPeriod.from;
  const isYear = hasChoice && choice === "year";
  const earlier = isYear ? yearBefore : previousPeriod;
  const list = useTransactions(isYear ? getMonthRange(yearBefore) : null);
  const label = getPeriodLabel(earlier);
  const comparedUntil = getComparedUntil(period, earlier, today);

  function renderContent() {
    if (list.status === "loading") return <Skeleton className="h-40" />;
    if (list.status === "error")
      return (
        <p className="text-muted">
          We couldn't load {label}. {getTryAgainText()}
        </p>
      );

    const before = filterByPeriod(
      isYear ? filterByAccount(list.transactions, accountId) : recent,
      earlier,
    ).filter(({ date }) => !comparedUntil || date <= comparedUntil);
    if (before.length === 0)
      return (
        <p className="text-muted">
          There's nothing in {label} to compare with.
        </p>
      );

    const totalsNow = getTotals(transactions, categories);
    const totalsBefore = getTotals(before, categories);
    return (
      <div className="grid grid-cols-1 gap-6">
        {comparedUntil && (
          <p className="-mt-3 text-sm text-muted">
            Counted up to {formatShortDate(comparedUntil)}, to be fair.
          </p>
        )}
        <dl className="flex flex-wrap gap-x-3 gap-y-2 tabular-nums">
          {(["received", "spent", "saved"] as const).map((name) => (
            <div key={name} className="flex-1 basis-1/4">
              <dt className="text-sm text-muted capitalize">{name}</dt>
              <dd className="font-semibold">
                {formatChange(totalsNow[name], totalsBefore[name])}
              </dd>
              <dd className="text-sm text-muted">
                <span className="whitespace-nowrap">
                  <Amount paise={totalsBefore[name]} />
                </span>{" "}
                before
              </dd>
            </div>
          ))}
        </dl>
        <CategoryChanges now={transactions} before={before} />
      </div>
    );
  }

  return (
    <Card>
      <SectionTitle
        action={
          hasChoice && (
            <Segments
              label="Compare with"
              options={{ before: "Before", year: "A year ago" }}
              value={choice}
              onChange={setChoice}
            />
          )
        }
      >
        {`Compared with ${label}`}
      </SectionTitle>
      {renderContent()}
    </Card>
  );
}
