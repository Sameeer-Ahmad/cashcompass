import type { Category, CategoryType } from "@/lib/categories";
import { getSpending, type Transaction } from "@/lib/transactions";

// A limit for one month only. null means no limit in that month.
export type MonthLimit = {
  id: string;
  month: string;
  categoryId: string;
  amountInPaise: number | null;
};

export type LimitStatus = "none" | "onTrack" | "near" | "over";

export type CategorySpend = {
  category: Category;
  spent: number;
  limit: number | null;
  status: LimitStatus;
};

const nearLimitPercent = 80;

function getStatus(
  type: CategoryType,
  spent: number,
  limit: number | null,
): LimitStatus {
  if (limit === null) return "none";
  if (spent > limit) return "over";
  // A paid bill always uses up its limit, so that's nothing to warn about.
  if (type === "bills") return "onTrack";
  return spent * 100 >= limit * nearLimitPercent ? "near" : "onTrack";
}

export function getLimit(
  category: Category,
  month: string,
  monthLimits: MonthLimit[],
) {
  const monthLimit = monthLimits.find(
    (limit) => limit.month === month && limit.categoryId === category.id,
  );
  return monthLimit ? monthLimit.amountInPaise : category.monthlyLimitInPaise;
}

export function getSpentByCategory(transactions: Transaction[]) {
  const spent = new Map<string, number>();
  for (const transaction of transactions)
    if (transaction.type === "expense" || transaction.type === "refund")
      spent.set(
        transaction.categoryId,
        (spent.get(transaction.categoryId) ?? 0) + getSpending(transaction),
      );
  return spent;
}

// Money put away has targets in the plan instead, so savings are left out.
export function getCategorySpends(
  transactions: Transaction[],
  categories: Category[],
  month: string,
  monthLimits: MonthLimit[],
): CategorySpend[] {
  const spentByCategory = getSpentByCategory(transactions);
  return categories
    .filter(({ type }) => type !== "savings")
    .map((category) => {
      const spent = spentByCategory.get(category.id) ?? 0;
      const limit = getLimit(category, month, monthLimits);
      return {
        category,
        spent,
        limit,
        status: getStatus(category.type, spent, limit),
      };
    });
}
