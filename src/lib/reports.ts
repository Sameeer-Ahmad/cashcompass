import type { Category, CategoryType } from "@/lib/categories";
import {
  addDays,
  countDays,
  getFirstDay,
  getLastDay,
  getWeekday,
  isWeekend,
} from "@/lib/dates";
import { getSpentByCategory } from "@/lib/limits";
import { getMonthRange, type Period } from "@/lib/period";
import { getTotals, hasMoney } from "@/lib/totals";
import { getSpending, type Transaction } from "@/lib/transactions";

// "none" is everything without an account, and "" is everything.
export function filterByAccount(
  transactions: Transaction[],
  accountId: string,
) {
  if (!accountId) return transactions;
  const wanted = accountId === "none" ? null : accountId;
  return transactions.filter((transaction) => transaction.accountId === wanted);
}

export function getTrends(
  transactions: Transaction[],
  categories: Category[],
  periods: Period[],
) {
  const trends = periods.map((period) => {
    const { from, to } = getMonthRange(period);
    return {
      period,
      ...getTotals(
        transactions.filter(({ month }) => month >= from && month <= to),
        categories,
      ),
    };
  });
  // The ones before someone started are left out.
  const first = trends.findIndex(hasMoney);
  return first === -1 ? [] : trends.slice(first);
}

export type Trend = ReturnType<typeof getTrends>[number];

export type CategoryChange = { category: Category; difference: number };

const maxChanges = 4;
// Smaller changes than ₹100 don't say much.
const smallestChange = 10_000;

export function getCategoryChanges(
  now: Transaction[],
  before: Transaction[],
  categories: Category[],
) {
  const spentNow = getSpentByCategory(now);
  const spentBefore = getSpentByCategory(before);
  const changes: CategoryChange[] = categories
    .filter(({ type }) => type !== "savings")
    .map((category) => ({
      category,
      difference:
        (spentNow.get(category.id) ?? 0) - (spentBefore.get(category.id) ?? 0),
    }))
    .filter(({ difference }) => Math.abs(difference) >= smallestChange)
    .toSorted((a, b) => Math.abs(b.difference) - Math.abs(a.difference));

  return {
    more: changes
      .filter(({ difference }) => difference > 0)
      .slice(0, maxChanges),
    less: changes
      .filter(({ difference }) => difference < 0)
      .slice(0, maxChanges),
  };
}

function leaveOut(
  leftOut: CategoryType[],
  transactions: Transaction[],
  categories: Category[],
) {
  const types = new Map(categories.map(({ id, type }) => [id, type]));
  return transactions.filter(
    (transaction) =>
      (transaction.type === "expense" || transaction.type === "refund") &&
      !leftOut.includes(types.get(transaction.categoryId) ?? "wants"),
  );
}

// What was spent up to each day of the month. The current month stops today.
export function getRunningTotals(
  transactions: Transaction[],
  categories: Category[],
  month: string,
  today: string,
) {
  const spending = leaveOut(["savings"], transactions, categories);
  const lastDay = getLastDay(month);
  const until = today < lastDay ? today : lastDay;
  const totals: number[] = [];
  let total = 0;

  for (let date = getFirstDay(month); date <= until; date = addDays(date, 1)) {
    for (const transaction of spending)
      if (transaction.date === date) total += getSpending(transaction);
    totals.push(total);
  }
  return totals;
}

export function getAveragePerDay(
  spent: number,
  from: string,
  to: string,
  today: string,
) {
  if (today < from || spent < 0) return undefined;
  return Math.round(spent / countDays(from, today < to ? today : to));
}

// Fewer days than this say more about one weekend than about a habit.
const minDaysForHabit = 28;

// The weekday with the highest average, without bills, because rent would always win.
export function getBiggestWeekday(
  transactions: Transaction[],
  categories: Category[],
  until: string,
) {
  // A refund says nothing about the weekday they spend on.
  const spending = leaveOut(
    ["bills", "savings"],
    transactions,
    categories,
  ).filter(({ type, date }) => type === "expense" && date <= until);
  const first = spending
    .map(({ date }) => date)
    .toSorted()
    .at(0);
  if (!first || countDays(first, until) < minDaysForHabit) return undefined;

  const weekdays = Array.from({ length: 7 }, () => ({ total: 0, days: 0 }));
  for (let date = first; date <= until; date = addDays(date, 1))
    weekdays[getWeekday(date)].days++;
  for (const { date, amountInPaise } of spending)
    weekdays[getWeekday(date)].total += amountInPaise;

  const averages = weekdays.map(({ total, days }) => Math.round(total / days));
  const average = Math.max(...averages);
  return { weekday: averages.indexOf(average), average };
}

// What was spent on each day, without bills.
export function getEverydaySpending(
  transactions: Transaction[],
  categories: Category[],
) {
  const days = new Map<string, number>();
  for (const { type, date, amountInPaise } of leaveOut(
    ["bills", "savings"],
    transactions,
    categories,
  ))
    if (type === "expense")
      days.set(date, (days.get(date) ?? 0) + amountInPaise);
  return days;
}

// An average weekday next to an average day of the weekend.
export function getAverageDays(days: Map<string, number>, until: string) {
  const first = [...days.keys()].toSorted().at(0);
  if (!first || countDays(first, until) < minDaysForHabit) return undefined;

  const weekday = { total: 0, days: 0 };
  const weekend = { total: 0, days: 0 };
  for (let date = first; date <= until; date = addDays(date, 1)) {
    const kind = isWeekend(date) ? weekend : weekday;
    kind.total += days.get(date) ?? 0;
    kind.days++;
  }
  return {
    weekday: Math.round(weekday.total / weekday.days),
    weekend: Math.round(weekend.total / weekend.days),
  };
}
