import { ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

function TransactionsPage() {
  return (
    <>
      <PageHeader title="Transactions" />
      <Card>
        <EmptyState
          icon={ReceiptText}
          title="Nothing here yet"
          description="Your income and expenses will appear here."
        />
      </Card>
    </>
  );
}

export { TransactionsPage as Component };
