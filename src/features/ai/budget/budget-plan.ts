import { getAiId } from "@/features/ai/category-id";
import {
  getAverage,
  getChoices,
  getPastMonths,
  minPastMonths,
  type PastMonths,
} from "@/features/ai/past-months";
import { toRoundRupees } from "@/features/ai/rupees";
import { maxCategories, type AiInputs, type AiResults } from "@/lib/ai";
import type { Bill } from "@/lib/bills";
import { cardBillCategoryId, type Category } from "@/lib/categories";
import type { GoalProgress } from "@/lib/goals";
import { getLimit, type MonthLimit } from "@/lib/limits";
import type { Transaction } from "@/lib/transactions";

type BudgetDetails = {
  transactions: Transaction[];
  categories: Category[];
  bills: Bill[];
  goalProgress: GoalProgress[];
  usualIncome: number | null;
  monthLimits: MonthLimit[];
  month: string;
  thisMonth: string;
};

export type BudgetRow = {
  category: Category;
  pastMonths: number[];
  usual: number;
  limit: number | null;
  // Limits that make sense, in rupees. Without enough months there are none.
  choices: number[];
};

// Smaller ones aren't worth a limit.
const smallestUsual = 10_000;

function listChoices({ type }: Category, pastMonths: number[], usual: number) {
  // One very expensive month shouldn't become the limit.
  const highest = Math.min(Math.max(...pastMonths), usual * 1.25);
  const amounts = [usual, highest];
  // Only wants can go below what they usually spend.
  if (type === "wants") amounts.push(usual * 0.8, usual * 0.9);
  return getChoices(amounts);
}

function getMonthlyBills(bills: Bill[], categories: Category[]) {
  const types = new Map(categories.map(({ id, type }) => [id, type]));
  return bills
    .filter(
      ({ isActive, categoryId }) =>
        isActive &&
        types.get(categoryId) === "bills" &&
        // What was bought with the card is already in the other categories.
        categoryId !== cardBillCategoryId,
    )
    .reduce((sum, { amountInPaise }) => sum + amountInPaise, 0);
}

function getMissing(past: PastMonths, income: number, rows: BudgetRow[]) {
  if (past.months.length < minPastMonths)
    return `The planner learns from whole months. It needs ${minPastMonths} of them, and you have ${past.months.length} so far.`;
  if (income === 0)
    return "Add your monthly income in Settings first, so the limits can fit in it.";
  if (!rows.some(({ choices }) => choices.length > 0))
    return "There's no category yet that you spend on every month.";
}

export function getBudgetPlan({
  transactions,
  categories,
  bills,
  goalProgress,
  usualIncome,
  monthLimits,
  month,
  thisMonth,
}: BudgetDetails) {
  const past = getPastMonths(transactions, categories, thisMonth);
  const income = usualIncome ?? past.received;
  const monthlyBills = Math.max(past.bills, getMonthlyBills(bills, categories));
  const forGoals = goalProgress.reduce(
    (sum, { eachMonthAfter, leftThisMonth }) =>
      sum + (eachMonthAfter || leftThisMonth),
    0,
  );
  const savings = Math.max(0, past.savedOutsideGoals) + forGoals;

  const rows = categories
    .filter(
      ({ type, isArchived }) =>
        (type === "needs" || type === "wants") && !isArchived,
    )
    .map((category): BudgetRow => {
      const pastMonths = past.getCategoryMonths(category.id);
      const usual = getAverage(pastMonths);
      const hasHistory =
        usual >= smallestUsual &&
        pastMonths.filter((paise) => paise > 0).length >= minPastMonths;
      return {
        category,
        pastMonths,
        usual,
        limit: getLimit(category, month, monthLimits),
        choices: hasHistory ? listChoices(category, pastMonths, usual) : [],
      };
    })
    .filter(({ usual, limit }) => usual > 0 || limit !== null)
    .toSorted((a, b) => b.usual - a.usual);

  const input: AiInputs["budget"] = {
    income: toRoundRupees(income),
    bills: toRoundRupees(monthlyBills),
    savings: toRoundRupees(savings),
    categories: rows
      .filter(({ choices }) => choices.length > 0)
      .slice(0, maxCategories)
      .map(({ category, pastMonths, choices }) => ({
        id: getAiId(category),
        type: category.type,
        pastMonths: pastMonths.map(toRoundRupees),
        choices,
      })),
  };

  return {
    pastMonths: past.months,
    income,
    spentEachMonth: past.spentEachMonth,
    bills: monthlyBills,
    savings,
    rows,
    input,
    missing: getMissing(past, income, rows),
  };
}

export type BudgetPlan = ReturnType<typeof getBudgetPlan>;

// What the income goes to, and what is still free.
export function getIncomeParts(
  { income, bills, savings, rows }: BudgetPlan,
  getAmount: (row: BudgetRow) => number,
) {
  const getSum = (type: "needs" | "wants") =>
    rows
      .filter(({ category }) => category.type === type)
      .reduce((sum, row) => sum + getAmount(row), 0);
  const parts = [
    { type: "bills" as const, paise: bills },
    { type: "needs" as const, paise: getSum("needs") },
    { type: "wants" as const, paise: getSum("wants") },
    { type: "savings" as const, paise: savings },
  ];
  const left = income - parts.reduce((sum, { paise }) => sum + paise, 0);
  return { parts, left };
}

export function getLimitNow({ limit, usual }: BudgetRow) {
  return limit ?? usual;
}

// A limit this close to the suggestion can stay.
const closeEnough = 0.05;

export function sortSuggestions(
  rows: BudgetRow[],
  { suggestions }: AiResults["budget"],
) {
  const all = rows.map((row) => {
    const suggestion = suggestions.find(
      ({ id }) => id === getAiId(row.category),
    );
    const amount = suggestion && suggestion.amount * 100;
    const isClose =
      amount !== undefined &&
      row.limit !== null &&
      Math.abs(amount - row.limit) <= row.limit * closeEnough;
    return { row, amount, reason: suggestion?.reason, isClose };
  });
  return {
    changes: all.flatMap(({ row, amount, reason, isClose }) =>
      amount !== undefined && reason !== undefined && !isClose
        ? [{ row, amount, reason }]
        : [],
    ),
    fine: all.filter(({ isClose }) => isClose),
    unknown: all.filter(({ amount }) => amount === undefined),
  };
}
