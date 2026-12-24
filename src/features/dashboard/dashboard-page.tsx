import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" />
      <Card>
        <EmptyState
          icon={LayoutDashboard}
          title="Nothing here yet"
          description="Your money at a glance will appear here."
        />
      </Card>
    </>
  );
}

export { DashboardPage as Component };
