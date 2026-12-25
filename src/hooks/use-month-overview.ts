import { useAmounts } from "@/hooks/use-amounts";
import { useList } from "@/hooks/use-list";
import { useMonth } from "@/hooks/use-month";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { getBillsDue } from "@/lib/bills";
import { addMonths } from "@/lib/dates";
import { getCategorySpends, type MonthLimit } from "@/lib/limits";
import { getPlan, getTips } from "@/lib/plan";
import { getTotals } from "@/lib/totals";

export function useMonthOverview() {
  const { month, today, thisMonth } = useMonth();
  const { profile, categories, bills, billPayments } = useUserData();
  const { formatAmount } = useAmounts();
  const lastMonth = addMonths(month, -1);
  const list = useTransactions({ from: month, to: month });
  const limits = useList<MonthLimit>("budgets", "month", {
    from: lastMonth,
    to: month,
  });

  if (list.status === "error" || limits.status === "error")
    return { status: "error" as const };
  if (list.status === "loading" || limits.status === "loading")
    return { status: "loading" as const };

  const { transactions } = list;
  const monthLimits = limits.items;
  const totals = getTotals(transactions, categories);
  const spends = getCategorySpends(
    transactions,
    categories,
    month,
    monthLimits,
  );
  const plan = getPlan({
    transactions,
    categories,
    totals,
    usualIncome: profile.monthlyIncomeInPaise,
    ownTargets: profile.plan,
  });
  const unpaidBills = getBillsDue(bills, billPayments, month, today)
    .filter(({ state }) => state !== "paid")
    .reduce((sum, { bill }) => sum + bill.amountInPaise, 0);

  return {
    status: "ready" as const,
    transactions,
    totals,
    spends,
    monthLimits,
    plan,
    tips:
      month === thisMonth
        ? getTips({ plan, totals, spends, unpaidBills, formatAmount })
        : [],
  };
}
