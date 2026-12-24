import { Tags } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" />
      <Card>
        <EmptyState
          icon={Tags}
          title="Nothing here yet"
          description="Your income and expense categories will appear here."
        />
      </Card>
    </>
  );
}

export { CategoriesPage as Component };
