import { getAiId } from "@/features/ai/category-id";
import { toRoundRupees } from "@/features/ai/rupees";
import { maxCategories, type AiInputs, type Change } from "@/lib/ai";
import type { Category, CategoryType } from "@/lib/categories";
import { addMonths, formatMonth, getMonth, listMonths } from "@/lib/dates";
import { getSpentByCategory } from "@/lib/limits";
import {
  filterByPeriod,
  getComparedUntil,
  getMonthsPeriod,
  getPreviousPeriod,
} from "@/lib/period";
import {
  getAverageDays,
  getCategoryChanges,
  getEverydaySpending,
  getTrends,
} from "@/lib/reports";
import { getTotals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

export const monthsInStory = 6;

type Payments = { count: number; paise: number };

// One bar of the waterfall. It starts where the one before it ended.
export type Step = {
  id: string;
  name: string;
  type?: CategoryType;
  difference: number;
  from: number;
  to: number;
  now: number;
  before: number;
  // Shows if they paid more often, or if each payment cost more.
  payments?: { now: Payments; before: Payments };
};

// Fewer than this say too little for the AI to explain.
const minTransactions = 8;

function toPercent(part: number, whole: number) {
  return whole > 0 ? Math.max(0, Math.round((part / whole) * 100)) : 0;
}

function getPayments(transactions: Transaction[], categoryId: string) {
  const paid = transactions.filter(
    (transaction) =>
      transaction.type === "expense" && transaction.categoryId === categoryId,
  );
  return {
    count: paid.length,
    paise: paid.reduce((sum, { amountInPaise }) => sum + amountInPaise, 0),
  };
}

function getChange(now: number, before: number): Change {
  if (now === before) return "same";
  return now > before ? "more" : "less";
}

// Did they pay more often, or did each payment cost more?
export function comparePayments(now: Payments, before: Payments) {
  const eachNow = now.paise / now.count;
  const eachBefore = before.paise / before.count;
  const hasBoth = now.count > 0 && before.count > 0;
  // Nobody pays exactly the same each time, so a small difference is left out.
  const isSameCost =
    !hasBoth || Math.abs(eachNow - eachBefore) < eachBefore * 0.05;
  return {
    eachNow,
    eachBefore,
    howOften: getChange(now.count, before.count),
    eachCost: isSameCost ? "same" : getChange(eachNow, eachBefore),
  };
}

function getSteps(
  now: Transaction[],
  before: Transaction[],
  categories: Category[],
): Step[] {
  const spentNow = getSpentByCategory(now);
  const spentBefore = getSpentByCategory(before);
  const totalNow = getTotals(now, categories).spent;
  const totalBefore = getTotals(before, categories).spent;
  const { more, less } = getCategoryChanges(now, before, categories);

  const listed = [...more, ...less].map(({ category, difference }) => ({
    id: category.id,
    name: category.name,
    type: category.type,
    difference,
    now: spentNow.get(category.id) ?? 0,
    before: spentBefore.get(category.id) ?? 0,
    payments: {
      now: getPayments(now, category.id),
      before: getPayments(before, category.id),
    },
  }));
  const sum = (key: "now" | "before") =>
    listed.reduce((total, step) => total + step[key], 0);
  const rest = {
    id: "rest",
    name: "Everything else",
    now: totalNow - sum("now"),
    before: totalBefore - sum("before"),
  };
  const restDifference = rest.now - rest.before;

  let end = 0;
  const steps = [
    ...listed,
    ...(restDifference === 0 ? [] : [{ ...rest, difference: restDifference }]),
  ]
    .toSorted((a, b) => b.difference - a.difference)
    .map((step) => {
      const from = end;
      end += step.difference;
      return { ...step, from, to: end };
    });
  return [
    ...steps,
    {
      id: "total",
      name: "In all",
      difference: end,
      from: 0,
      to: end,
      now: totalNow,
      before: totalBefore,
    },
  ];
}

// Everything on the Insights page, worked out from the last 6 months.
export function getMonthStory(
  transactions: Transaction[],
  categories: Category[],
  month: string,
  today: string,
) {
  const period = getMonthsPeriod(month, 1);
  const previous = getPreviousPeriod(period);
  const comparedUntil = getComparedUntil(period, previous, today);
  const now = filterByPeriod(transactions, period);
  const wholeBefore = filterByPeriod(transactions, previous);
  const before = wholeBefore.filter(
    ({ date }) => !comparedUntil || date <= comparedUntil,
  );
  const hasBefore = before.length > 0;
  const totals = getTotals(now, categories);
  const totalsBefore = getTotals(before, categories);

  const spentNow = getSpentByCategory(now);
  const spentBefore = getSpentByCategory(before);
  const categorySpends = categories
    .filter(({ type }) => type !== "savings")
    .map((category) => ({
      category,
      now: spentNow.get(category.id) ?? 0,
      before: spentBefore.get(category.id) ?? 0,
    }))
    .filter(({ now, before }) => now > 0 || before > 0)
    .toSorted((a, b) => Math.max(b.now, b.before) - Math.max(a.now, a.before));

  const savingsRates = getTrends(
    transactions,
    categories,
    listMonths(addMonths(month, 1 - monthsInStory), month).map((month) =>
      getMonthsPeriod(month, 1),
    ),
  ).map(({ period, received, saved, spent }) => ({
    month: getMonth(period.from),
    percent: toPercent(saved, received),
    spent,
  }));

  const until = today < period.to ? today : period.to;
  const averageDay = getAverageDays(
    getEverydaySpending([...wholeBefore, ...now], categories),
    until,
  );

  const toFigures = ({ received, spent, saved }: typeof totals) => ({
    received: toRoundRupees(received),
    spent: toRoundRupees(spent),
    saved: toRoundRupees(saved),
  });
  const input: AiInputs["insights"] = {
    isMonthOver: today > period.to,
    now: toFigures(totals),
    before: hasBefore ? toFigures(totalsBefore) : null,
    savingsRates: savingsRates.map(({ percent }) => percent),
    averageDay: averageDay
      ? {
          weekday: toRoundRupees(averageDay.weekday),
          weekend: toRoundRupees(averageDay.weekend),
        }
      : null,
    categories: categorySpends
      .slice(0, maxCategories)
      .map(({ category, ...spend }) => {
        const { howOften, eachCost } = comparePayments(
          getPayments(now, category.id),
          getPayments(before, category.id),
        );
        return {
          id: getAiId(category),
          type: category.type,
          now: toRoundRupees(spend.now),
          before: toRoundRupees(spend.before),
          howOften,
          eachCost,
        };
      }),
  };

  return {
    period,
    previous,
    comparedUntil,
    totals,
    totalsBefore: hasBefore ? totalsBefore : undefined,
    transactionCount: now.length,
    missing:
      now.length < minTransactions
        ? `Your money guide needs at least ${minTransactions} transactions in a month. You have ${now.length} in ${formatMonth(month)}, so keep adding what you spend.`
        : undefined,
    steps: hasBefore ? getSteps(now, before, categories) : [],
    categorySpends,
    savingsRates,
    averageDay,
    input,
  };
}

export type MonthStory = ReturnType<typeof getMonthStory>;
