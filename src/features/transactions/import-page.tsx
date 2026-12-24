import { FileUp } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function ImportPage() {
  return (
    <>
      <PageHeader title="Import transactions" />
      <Card>
        <EmptyState
          icon={FileUp}
          title="Nothing here yet"
          description="You will be able to add transactions from a file here."
        />
      </Card>
    </>
  );
}

export { ImportPage as Component };
