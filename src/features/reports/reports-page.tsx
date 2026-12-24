import { ChartColumn } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function ReportsPage() {
  return (
    <>
      <PageHeader title="Reports" />
      <Card>
        <EmptyState
          icon={ChartColumn}
          title="Nothing here yet"
          description="Your charts and trends will appear here."
        />
      </Card>
    </>
  );
}

export { ReportsPage as Component };
