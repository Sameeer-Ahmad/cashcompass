import type { Account } from "@/lib/accounts";
import type { Category } from "@/lib/categories";
import {
  addDays,
  formatShortDate,
  getMonth,
  getWeekdayName,
} from "@/lib/dates";
import { getSpentByCategory } from "@/lib/limits";
import { formatPercent } from "@/lib/money";
import type { Period } from "@/lib/period";
import { getAveragePerDay, getBiggestWeekday } from "@/lib/reports";
import { getTotals } from "@/lib/totals";
import { getSpending, type Transaction } from "@/lib/transactions";

export type Insight = {
  id:
    | "kept"
    | "average"
    | "weekday"
    | "category"
    | "largest"
    | "quietDays"
    | "account";
  title: string;
  text: string;
};

type InsightDetails = {
  period: Period;
  transactions: Transaction[];
  // Also has earlier ones, because a habit takes a few weeks to show.
  recent: Transaction[];
  categories: Category[];
  accounts: Account[];
  today: string;
  formatAmount: (paise: number) => string;
};

function getHighest(amounts: Map<string, number>) {
  return [...amounts].toSorted(([, a], [, b]) => b - a).at(0);
}

export function getInsights({
  period,
  transactions,
  recent,
  categories,
  accounts,
  today,
  formatAmount,
}: InsightDetails) {
  const insights: Insight[] = [];
  const { received, spent } = getTotals(transactions, categories);
  const until = today < period.to ? today : period.to;
  const savingIds = categories
    .filter(({ type }) => type === "savings")
    .map(({ id }) => id);
  const spending = transactions.filter(
    (transaction) =>
      "categoryId" in transaction &&
      !savingIds.includes(transaction.categoryId),
  );

  if (received > 0 && spent <= received)
    insights.push({
      id: "kept",
      title: `You kept ${formatPercent(received - Math.max(0, spent), received)}`,
      text: "Of what you received. The rest was spent.",
    });
  else if (received > 0)
    insights.push({
      id: "kept",
      title: `You spent ${formatAmount(spent - received)} more`,
      text: "Than you received.",
    });

  const average = getAveragePerDay(spent, period.from, period.to, today);
  if (average)
    insights.push({
      id: "average",
      title: `${formatAmount(average)} a day`,
      text: "Spent on an average day.",
    });

  const byCategory = getHighest(getSpentByCategory(spending));
  const category = categories.find(({ id }) => id === byCategory?.[0]);
  if (byCategory && category && spent > 0 && byCategory[1] < spent)
    insights.push({
      id: "category",
      title: `${formatPercent(byCategory[1], spent)} went to ${category.name}`,
      text: `${formatAmount(byCategory[1])}, more than anything else.`,
    });

  const getCost = (transaction: Transaction) =>
    transaction.type === "expense"
      ? transaction.amountInPaise - transaction.refundedInPaise
      : 0;
  const [largest] = spending.toSorted((a, b) => getCost(b) - getCost(a));
  const isWholeCategory = largest && getCost(largest) === byCategory?.[1];
  if (largest?.type === "expense" && getCost(largest) > 0 && !isWholeCategory) {
    const name = categories.find(({ id }) => id === largest.categoryId)?.name;
    insights.push({
      id: "largest",
      title: `${formatAmount(getCost(largest))} at once`,
      text: `Your largest expense: ${[name, largest.note].filter(Boolean).join(", ")} on ${formatShortDate(largest.date)}.`,
    });
  }

  const weekday = getBiggestWeekday(recent, categories, until);
  if (weekday)
    insights.push({
      id: "weekday",
      title: `${getWeekdayName(weekday.weekday)}s cost the most`,
      text: `${formatAmount(weekday.average)} on average, without bills.`,
    });

  if (period.byMonth && getMonth(period.from) === getMonth(period.to)) {
    const spentOn = new Set(
      spending.filter(({ type }) => type === "expense").map(({ date }) => date),
    );
    const lastDay = until === today ? addDays(today, -1) : until;
    let quietDays = 0;
    for (let date = period.from; date <= lastDay; date = addDays(date, 1))
      if (!spentOn.has(date)) quietDays++;
    if (quietDays > 0 && spentOn.size > 0)
      insights.push({
        id: "quietDays",
        title: `${quietDays} ${quietDays === 1 ? "day" : "days"} without spending`,
        text: "Days when you didn't pay for anything.",
      });
  }

  const byAccount = new Map<string, number>();
  for (const transaction of spending) {
    const { accountId } = transaction;
    if (accountId)
      byAccount.set(
        accountId,
        (byAccount.get(accountId) ?? 0) + getSpending(transaction),
      );
  }
  const main = getHighest(byAccount);
  const account = accounts.find(({ id }) => id === main?.[0]);
  if (main && account && byAccount.size > 1 && main[1] > 0 && main[1] < spent)
    insights.push({
      id: "account",
      title: `${formatPercent(main[1], spent)} came from ${account.name}`,
      text: "The account you spend from the most.",
    });

  return insights;
}
