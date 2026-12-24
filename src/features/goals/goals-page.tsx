import { Target } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function GoalsPage() {
  return (
    <>
      <PageHeader title="Goals" />
      <Card>
        <EmptyState
          icon={Target}
          title="Nothing here yet"
          description="Your savings goals will appear here."
        />
      </Card>
    </>
  );
}

export { GoalsPage as Component };
