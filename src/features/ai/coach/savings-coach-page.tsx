import { Target } from "lucide-react";
import { Link } from "react-router";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { AiPanel } from "@/features/ai/ai-panel";
import { getGoalPaths } from "@/features/ai/coach/coach-plan";
import { GoalRoad } from "@/features/ai/coach/goal-road";
import { SavingIdeas } from "@/features/ai/coach/saving-ideas";
import { useGuide } from "@/features/ai/use-guide";
import { useMonth } from "@/hooks/use-month";
import { useUserData } from "@/hooks/use-user-data";

function SavingsCoachPage() {
  const { thisMonth } = useMonth();
  const { goals } = useUserData();
  const { hasError, plan, ai, answer } = useGuide().coach;

  if (hasError) return <TransactionsError />;
  if (!plan)
    return (
      <output>
        <span className="sr-only">Loading your goals</span>
        <Skeleton className="h-96" />
      </output>
    );
  if (plan.goals.length === 0)
    return (
      <Card>
        <EmptyState
          icon={Target}
          title={
            goals.length === 0
              ? "Add a savings goal first"
              : "You've reached all your goals"
          }
          description="The coach finds money for something you want. Tell it what you are saving for, and by when."
          action={
            <Link
              to="/goals"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary/90"
            >
              Add a goal
            </Link>
          }
        />
      </Card>
    );
  if (answer)
    return (
      <SavingIdeas
        key={answer.writtenAt.getTime()}
        ai={ai}
        result={answer.result}
        plan={plan}
      />
    );

  return (
    <>
      <GoalRoad paths={getGoalPaths(plan.goals, 0, thisMonth)} />
      <AiPanel
        ai={ai}
        title="Find ways to reach your goals sooner"
        description="AI looks at what you usually spend and picks a few small changes you could keep. You choose which ones to do."
        buttonLabel="Find savings"
        missing={plan.missing}
      />
    </>
  );
}

export { SavingsCoachPage as Component };
