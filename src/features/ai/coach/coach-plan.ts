import { getAiId } from "@/features/ai/category-id";
import {
  getAverage,
  getChoices,
  getPastMonths,
  minPastMonths,
} from "@/features/ai/past-months";
import { toRoundRupees } from "@/features/ai/rupees";
import { maxCategories, type AiInputs } from "@/lib/ai";
import type { Category } from "@/lib/categories";
import { addMonths, listMonths } from "@/lib/dates";
import { getGoalProgress, type Deposit, type Goal } from "@/lib/goals";
import type { Transaction } from "@/lib/transactions";

// Something that could save money each month, with amounts that make sense.
export type Idea = {
  id: string;
  type: "wants" | "needs" | "subscriptions" | "left";
  category?: Category;
  // What they spend now. The saving comes off this.
  now: number;
  usual: number;
  choices: number[];
  // How many subscriptions they paid for last month.
  payments?: number;
};

export type CoachGoal = {
  goal: Goal;
  saved: number;
  remaining: number;
  fraction: number;
  // What went in on average in the last months.
  perMonth: number;
};

const smallestIdea = 50_000;
const maxSubscriptions = 4;

function getIdeas(
  transactions: Transaction[],
  categories: Category[],
  thisMonth: string,
) {
  const past = getPastMonths(transactions, categories, thisMonth);
  const lastMonth = past.months.at(-1);

  function getSubscriptionPrices() {
    const paid = transactions.filter(
      (item) =>
        item.type === "expense" &&
        item.categoryId === "subscriptions" &&
        item.month === lastMonth,
    );
    return paid.map(({ amountInPaise }) => amountInPaise);
  }

  function getIdea(category: Category): Idea[] {
    const { type } = category;
    const id = getAiId(category);
    const months = past.getCategoryMonths(category.id);
    const usual = getAverage(months);

    if (id === "subscriptions") {
      const prices = getSubscriptionPrices();
      const now = prices.reduce((sum, price) => sum + price, 0);
      const choices = [
        ...new Set(prices.map((price) => Math.round(price / 100))),
      ]
        .toSorted((a, b) => a - b)
        .slice(0, maxSubscriptions);
      return choices.length > 0
        ? [
            {
              id,
              type: "subscriptions",
              category,
              now,
              usual,
              choices,
              payments: prices.length,
            },
          ]
        : [];
    }

    if (type === "wants") {
      const isRegular = months.filter((paise) => paise > 0).length > 1;
      return isRegular && usual >= smallestIdea
        ? [
            {
              id,
              type,
              category,
              now: usual,
              usual,
              choices: getChoices([usual * 0.1, usual * 0.2, usual * 0.3]),
            },
          ]
        : [];
    }

    // Needs only count when the last month was well above the ones before.
    const now = months.at(-1) ?? 0;
    const before = getAverage(months.slice(0, -1));
    const extra = now - before;
    return type === "needs" &&
      before > 0 &&
      extra >= smallestIdea &&
      now >= before * 1.15
      ? [
          {
            id,
            type,
            category,
            now,
            usual: before,
            choices: getChoices([extra / 2, extra]),
          },
        ]
      : [];
  }

  const ideas = categories
    .filter(({ isArchived }) => !isArchived)
    .flatMap(getIdea)
    .toSorted((a, b) => b.now - a.now)
    .slice(0, maxCategories - 1);
  if (past.left >= smallestIdea * 2)
    ideas.push({
      id: "left",
      type: "left",
      now: past.left,
      usual: past.left,
      choices: getChoices([past.left * 0.25, past.left * 0.5]),
    });
  return { ideas, pastMonths: past.months };
}

function getGoals(
  goals: Goal[],
  deposits: Deposit[],
  today: string,
  thisMonth: string,
): CoachGoal[] {
  return goals
    .map((goal) => {
      const own = deposits.filter(({ goalId }) => goalId === goal.id);
      const progress = getGoalProgress(goal, own, today);
      const from = addMonths(thisMonth, -3);
      const months = listMonths(
        goal.startMonth > from ? goal.startMonth : from,
        addMonths(thisMonth, -1),
      );
      const perMonth = getAverage(
        months.map((month) =>
          own
            .filter((deposit) => deposit.month === month)
            .reduce((sum, { amountInPaise }) => sum + amountInPaise, 0),
        ),
      );
      return {
        goal,
        saved: progress.saved,
        remaining: progress.remaining,
        fraction: progress.fraction,
        // A goal from this month has no whole month to go by.
        perMonth: months.length > 0 ? perMonth : progress.putThisMonth,
      };
    })
    .filter(({ remaining }) => remaining > 0)
    .toSorted((a, b) => a.goal.endMonth.localeCompare(b.goal.endMonth));
}

function getMonthsLeft(endMonth: string, thisMonth: string) {
  return Math.max(1, listMonths(thisMonth, endMonth).length - 1);
}

export function getCoachPlan({
  transactions,
  categories,
  goals,
  deposits,
  today,
  thisMonth,
}: {
  transactions: Transaction[];
  categories: Category[];
  goals: Goal[];
  deposits: Deposit[];
  today: string;
  thisMonth: string;
}) {
  const { ideas, pastMonths } = getIdeas(transactions, categories, thisMonth);
  const openGoals = getGoals(goals, deposits, today, thisMonth);

  const input: AiInputs["coach"] = {
    // The ones they need first.
    goals: openGoals.map(({ goal, remaining, perMonth }) => ({
      stillNeeded: toRoundRupees(remaining),
      monthsLeft: getMonthsLeft(goal.endMonth, thisMonth),
      perMonthNow: toRoundRupees(perMonth),
    })),
    ideas: ideas.map(({ id, type, usual, choices }) => ({
      id,
      type,
      usual: toRoundRupees(usual),
      choices,
    })),
  };

  function getMissing() {
    if (pastMonths.length < minPastMonths)
      return `The coach learns from whole months. It needs ${minPastMonths} of them, and you have ${pastMonths.length} so far.`;
    if (ideas.length === 0)
      return "Nothing stands out to save on. Your spending is already low and steady.";
  }

  return { ideas, pastMonths, goals: openGoals, input, missing: getMissing() };
}

export type CoachPlan = ReturnType<typeof getCoachPlan>;

const maxMonthsAhead = 1200;

function getReadyMonth(remaining: number, perMonth: number, thisMonth: string) {
  return perMonth > 0
    ? addMonths(
        thisMonth,
        Math.min(maxMonthsAhead, Math.ceil(remaining / perMonth)),
      )
    : undefined;
}

// The extra money first gets the goals ready on time, starting with the one they
// need first. What is left after that goes to that first goal.
export function getGoalPaths(
  goals: CoachGoal[],
  extraPerMonth: number,
  thisMonth: string,
) {
  let free = extraPerMonth;
  const extras = goals.map(({ goal, remaining, perMonth }) => {
    const months = getMonthsLeft(goal.endMonth, thisMonth);
    const needed = Math.max(0, Math.ceil(remaining / months) - perMonth);
    const extra = Math.min(free, needed);
    free -= extra;
    return extra;
  });
  if (extras.length > 0) extras[0] += free;

  return goals.map((item, index) => {
    const { goal, remaining, perMonth } = item;
    const readyMonth = getReadyMonth(
      remaining,
      perMonth + extras[index],
      thisMonth,
    );
    return {
      ...item,
      extra: extras[index],
      readyNow: getReadyMonth(remaining, perMonth, thisMonth),
      readyMonth,
      isLate: !readyMonth || readyMonth > goal.endMonth,
    };
  });
}

export type GoalPath = ReturnType<typeof getGoalPaths>[number];

// The usual limit that goes with an idea, in tens of rupees. Some have none.
export function getNewLimit({ category, now }: Idea, saving: number) {
  const limit = Math.ceil((now - saving) / 1000) * 1000;
  return category && limit > 0 ? limit : undefined;
}
