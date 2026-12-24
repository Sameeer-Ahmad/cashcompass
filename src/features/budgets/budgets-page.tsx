import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function BudgetsPage() {
  return (
    <>
      <PageHeader title="Budgets" />
      <Card>
        <EmptyState
          icon={Wallet}
          title="Nothing here yet"
          description="Your monthly limits will appear here."
        />
      </Card>
    </>
  );
}

export { BudgetsPage as Component };
