import type { Category } from "@/lib/categories";
import {
  addMonths,
  formatMonthName,
  getDayOfMonth,
  getMonth,
  listMonths,
} from "@/lib/dates";
import { getSpentByCategory } from "@/lib/limits";
import { getTotals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

// One month can be unusual, so suggestions need at least two whole ones.
export const minPastMonths = 2;

// Someone who starts after this day has only added a part of that month.
const latestStartDay = 7;

export function getPastRange(thisMonth: string) {
  return { from: addMonths(thisMonth, -3), to: addMonths(thisMonth, -1) };
}

const listFormat = new Intl.ListFormat("en-IN");

export function formatMonthNames(months: string[]) {
  return listFormat.format(months.map(formatMonthName));
}

export function getAverage(amounts: number[]) {
  const sum = amounts.reduce((total, amount) => total + amount, 0);
  return amounts.length > 0 ? Math.round(sum / amounts.length) : 0;
}

// The last 3 whole months, without the ones from before they used the app.
export function getPastMonths(
  transactions: Transaction[],
  categories: Category[],
  thisMonth: string,
) {
  const { from, to } = getPastRange(thisMonth);
  const savingsIds = categories
    .filter(({ type }) => type === "savings")
    .map(({ id }) => id);
  const [firstDate] = transactions
    .filter(
      (item) =>
        item.type === "expense" && !savingsIds.includes(item.categoryId),
    )
    .map(({ date }) => date)
    .toSorted();
  const isWhole = (month: string) =>
    month !== getMonth(firstDate) || getDayOfMonth(firstDate) <= latestStartDay;

  const months = listMonths(from, to)
    .map((month) => {
      const own = transactions.filter((item) => item.month === month);
      return {
        month,
        totals: getTotals(own, categories),
        spent: getSpentByCategory(own),
        forGoals: own
          .filter((item) => item.type === "expense" && item.goalId)
          .reduce((sum, { amountInPaise }) => sum + amountInPaise, 0),
      };
    })
    .filter(({ month, totals }) => totals.spent > 0 && isWhole(month));

  return {
    months: months.map(({ month }) => month),
    received: getAverage(months.map(({ totals }) => totals.received)),
    spentEachMonth: getAverage(months.map(({ totals }) => totals.spent)),
    bills: getAverage(months.map(({ totals }) => totals.byType.bills)),
    savedOutsideGoals: getAverage(
      months.map(({ totals, forGoals }) => totals.saved - forGoals),
    ),
    left: getAverage(months.map(({ totals }) => totals.left)),
    getCategoryMonths: (id: string) =>
      months.map(({ spent }) => Math.max(0, spent.get(id) ?? 0)),
  };
}

export type PastMonths = ReturnType<typeof getPastMonths>;

// In whole rupees, easy to remember.
export function toNiceRupees(paise: number) {
  const rupees = paise / 100;
  const step = rupees < 1000 ? 50 : 100;
  return Math.max(step, Math.round(rupees / step) * step);
}

export function getChoices(amounts: number[]) {
  return [...new Set(amounts.map(toNiceRupees))].toSorted((a, b) => a - b);
}
