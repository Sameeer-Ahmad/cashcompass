import { useOutletContext } from "react-router";
import { getBudgetPlan } from "@/features/ai/budget/budget-plan";
import { getCoachPlan } from "@/features/ai/coach/coach-plan";
import {
  getMonthStory,
  monthsInStory,
} from "@/features/ai/insights/month-story";
import { getPastRange } from "@/features/ai/past-months";
import { useAiResult } from "@/features/ai/use-ai-result";
import { useList } from "@/hooks/use-list";
import { useMonth } from "@/hooks/use-month";
import { useDeposits, useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { addMonths } from "@/lib/dates";
import { getGoalProgress } from "@/lib/goals";
import type { MonthLimit } from "@/lib/limits";

function useInsights() {
  const { month, today } = useMonth();
  const { categories } = useUserData();
  const list = useTransactions({
    from: addMonths(month, 1 - monthsInStory),
    to: month,
  });
  const story =
    list.status === "ready"
      ? getMonthStory(list.transactions, categories, month, today)
      : undefined;
  const ai = useAiResult("insights", month, story?.input);

  return {
    hasError: list.status === "error",
    story,
    ai,
    answer: story?.missing ? undefined : ai.answer,
  };
}

function useBudget() {
  const { month, thisMonth, today } = useMonth();
  const { profile, categories, bills, goals } = useUserData();
  const list = useTransactions(getPastRange(thisMonth));
  const limits = useList<MonthLimit>("budgets", "month", {
    from: month,
    to: month,
  });
  const deposits = useDeposits();
  const plan =
    list.status === "ready" &&
    limits.status === "ready" &&
    deposits.status === "ready"
      ? getBudgetPlan({
          transactions: list.transactions,
          categories,
          bills,
          goalProgress: goals.map((goal) =>
            getGoalProgress(
              goal,
              deposits.items.filter(({ goalId }) => goalId === goal.id),
              today,
            ),
          ),
          usualIncome: profile.monthlyIncomeInPaise,
          monthLimits: limits.items,
          month,
          thisMonth,
        })
      : undefined;
  const ai = useAiResult("budget", month, plan?.input);
  const isUsable = !plan?.missing && !ai.answer?.isOld && month >= thisMonth;

  return {
    hasError: [list, limits, deposits].some(({ status }) => status === "error"),
    plan,
    monthLimits: limits.status === "ready" ? limits.items : [],
    ai,
    answer: isUsable ? ai.answer : undefined,
  };
}

function useCoach() {
  const { today, thisMonth } = useMonth();
  const { categories, goals } = useUserData();
  const list = useTransactions(getPastRange(thisMonth));
  const deposits = useDeposits();
  const plan =
    list.status === "ready" && deposits.status === "ready"
      ? getCoachPlan({
          transactions: list.transactions,
          categories,
          goals,
          deposits: deposits.items,
          today,
          thisMonth,
        })
      : undefined;
  const ai = useAiResult("coach", thisMonth, plan?.input);
  const isUsable =
    !plan?.missing && !ai.answer?.isOld && plan?.goals.length !== 0;

  return {
    hasError: list.status === "error" || deposits.status === "error",
    plan,
    ai,
    answer: isUsable ? ai.answer : undefined,
  };
}

// The figures of all three pages. The tiles above them need these too.
export function useGuideFigures() {
  return { insights: useInsights(), budget: useBudget(), coach: useCoach() };
}

export type Guide = ReturnType<typeof useGuideFigures>;

export function useGuide() {
  return useOutletContext<Guide>();
}
