import { CalendarCheck } from "lucide-react";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { AiPanel } from "@/features/ai/ai-panel";
import { getLimitNow } from "@/features/ai/budget/budget-plan";
import { SalaryBar } from "@/features/ai/budget/salary-bar";
import { SuggestedLimits } from "@/features/ai/budget/suggested-limits";
import { useGuide } from "@/features/ai/use-guide";
import { useMonth } from "@/hooks/use-month";
import { formatMonth } from "@/lib/dates";

function BudgetPlannerPage() {
  const { month, thisMonth, changeMonth } = useMonth();
  const { hasError, plan, monthLimits, ai, answer } = useGuide().budget;

  if (month < thisMonth)
    return (
      <Card>
        <EmptyState
          icon={CalendarCheck}
          title={`${formatMonth(month)} is over`}
          description="You can plan this month or a later one."
          action={
            <Button onClick={() => changeMonth(thisMonth)}>
              Plan {formatMonth(thisMonth)}
            </Button>
          }
        />
      </Card>
    );
  if (hasError) return <TransactionsError />;
  if (!plan)
    return (
      <output>
        <span className="sr-only">Loading your budget</span>
        <Skeleton className="h-96" />
      </output>
    );
  if (answer)
    return (
      <SuggestedLimits
        key={month + answer.writtenAt.getTime()}
        ai={ai}
        result={answer.result}
        plan={plan}
        month={month}
        monthLimits={monthLimits}
      />
    );

  return (
    <>
      <AiPanel
        ai={ai}
        title={`Plan your ${formatMonth(month)} limits with AI`}
        description="It looks at your last months, bills and goals, and suggests a limit for each category. Nothing changes until you say so."
        buttonLabel="Suggest limits"
        missing={plan.missing}
      />
      {plan.income > 0 && (
        <SalaryBar
          title={`Where your money goes in ${formatMonth(month)}`}
          plan={plan}
          getAmount={getLimitNow}
        />
      )}
      <TextLink to="/budgets" className="w-fit">
        Set limits yourself
      </TextLink>
    </>
  );
}

export { BudgetPlannerPage as Component };
