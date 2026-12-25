import type { Category, CategoryType } from "@/lib/categories";
import { countDays, getFirstDay, getLastDay, getMonth } from "@/lib/dates";
import { getSpending, type Transaction } from "@/lib/transactions";

export function getTotals(transactions: Transaction[], categories: Category[]) {
  const types = new Map(categories.map(({ id, type }) => [id, type]));
  const byType: Record<CategoryType, number> = {
    bills: 0,
    needs: 0,
    wants: 0,
    savings: 0,
  };
  let received = 0;
  let refunded = 0;

  for (const transaction of transactions) {
    if (transaction.type === "income") received += transaction.amountInPaise;
    // An unknown category still counts, so the totals always add up.
    else if (transaction.type !== "transfer")
      byType[types.get(transaction.categoryId) ?? "wants"] +=
        getSpending(transaction);
    if (transaction.type === "refund") refunded += transaction.amountInPaise;
  }

  const spent = byType.bills + byType.needs + byType.wants;
  const saved = byType.savings;
  const left = received - spent - saved;
  // What was spent already leaves out what came back.
  return { received, spent, saved, left, refunded, byType };
}

export type Totals = ReturnType<typeof getTotals>;

// Checked one by one, because a refund on its own adds up to nothing.
export function hasMoney({ received, spent, saved, refunded }: Totals) {
  return [received, spent, saved, refunded].some((amount) => amount !== 0);
}

// What can be spent each day until the month ends, counting today.
export function getDailyAllowance(left: number, month: string, today: string) {
  const thisMonth = getMonth(today);
  if (month < thisMonth || left < 0) return undefined;
  const start = month === thisMonth ? today : getFirstDay(month);
  const days = countDays(start, getLastDay(month));
  return { perDay: Math.floor(left / days), days };
}
