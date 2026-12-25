import { addMonths, getMonth, listMonths } from "@/lib/dates";
import type { ExpenseDetails, Transaction } from "@/lib/transactions";

export type GoalDetails = {
  name: string;
  targetInPaise: number;
  // Saved before the goal was added, so it isn't in any month.
  startingAmountInPaise: number;
  startMonth: string;
  endMonth: string;
  // Where the money is kept.
  categoryId: string;
};

export type Goal = GoalDetails & { id: string };

// Money put in is a normal saving with the goal's id, so it's only counted once.
export type Deposit = Transaction & ExpenseDetails;

// Rounded up to whole rupees, so the last month never falls short.
export function getMonthlyPart(amount: number, months: number) {
  if (amount <= 0 || months <= 0) return 0;
  return Math.min(amount, Math.ceil(amount / months / 100) * 100);
}

function getState(goal: Goal, remaining: number, thisMonth: string) {
  if (remaining === 0) return "done";
  if (thisMonth > goal.endMonth) return "ended";
  return thisMonth < goal.startMonth ? "upcoming" : "active";
}

export function getGoalProgress(
  goal: Goal,
  deposits: Deposit[],
  today: string,
) {
  const { targetInPaise, startingAmountInPaise, startMonth, endMonth } = goal;
  const thisMonth = getMonth(today);
  const sum = (list: Deposit[]) =>
    list.reduce((total, { amountInPaise }) => total + amountInPaise, 0);

  const saved = startingAmountInPaise + sum(deposits);
  const remaining = Math.max(0, targetInPaise - saved);
  const state = getState(goal, remaining, thisMonth);
  const months = listMonths(startMonth, endMonth);
  const monthsAfter = months.filter((month) => month > thisMonth).length;
  const monthsBefore = months.filter((month) => month < thisMonth).length;

  // This month's part is set when the month starts. Putting some in makes it smaller.
  const putThisMonth = sum(deposits.filter(({ month }) => month === thisMonth));
  const part = getMonthlyPart(remaining + putThisMonth, monthsAfter + 1);
  const leftThisMonth =
    state === "active"
      ? Math.min(remaining, Math.max(0, part - putThisMonth))
      : 0;

  const evenPace =
    startingAmountInPaise +
    Math.floor(
      ((targetInPaise - startingAmountInPaise) * monthsBefore) / months.length,
    );

  return {
    state,
    saved,
    remaining,
    fraction: Math.min(1, saved / targetInPaise),
    monthCount: months.length,
    monthsAfter,
    putThisMonth,
    leftThisMonth,
    eachMonthAfter: getMonthlyPart(remaining - leftThisMonth, monthsAfter),
    eachMonthIfSkipped: getMonthlyPart(remaining, monthsAfter),
    isBehind: state === "active" && saved < evenPace,
  };
}

export type GoalProgress = ReturnType<typeof getGoalProgress>;

export function getLastGoalMonth(startMonth: string, today: string) {
  const thisMonth = getMonth(today);
  return addMonths(startMonth > thisMonth ? startMonth : thisMonth, 59);
}
