import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function BillsPage() {
  return (
    <>
      <PageHeader title="Bills" />
      <Card>
        <EmptyState
          icon={CalendarCheck}
          title="Nothing here yet"
          description="Your recurring bills will appear here."
        />
      </Card>
    </>
  );
}

export { BillsPage as Component };
