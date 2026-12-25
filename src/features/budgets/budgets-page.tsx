import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Segments } from "@/components/ui/segments";
import { Skeleton } from "@/components/ui/skeleton";
import { Limits } from "@/features/budgets/limits";
import { MyPlan } from "@/features/budgets/my-plan";
import { useMonth } from "@/hooks/use-month";
import { useMonthOverview } from "@/hooks/use-month-overview";

function BudgetsPage() {
  const { month } = useMonth();
  const overview = useMonthOverview();
  const [view, setView] = useState<"plan" | "limits">("plan");

  function renderContent() {
    if (overview.status === "error") return <TransactionsError />;
    if (overview.status === "loading")
      return (
        <output>
          <span className="sr-only">Loading your budget</span>
          <Skeleton className="h-96" />
        </output>
      );
    return view === "plan" ? (
      <MyPlan {...overview} />
    ) : (
      <Limits key={month} {...overview} />
    );
  }

  return (
    <>
      <PageHeader
        title="Budget"
        description="How much to spend and save each month, so your money lasts."
        action={
          <Segments
            label="View"
            options={{ plan: "My plan", limits: "Limits" }}
            value={view}
            onChange={setView}
          />
        }
      />
      {renderContent()}
    </>
  );
}

export { BudgetsPage as Component };
