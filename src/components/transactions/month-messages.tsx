import { CloudOff, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useAddToMonth } from "@/hooks/use-add-to-month";
import { useMonth } from "@/hooks/use-month";
import { formatMonth } from "@/lib/dates";
import { getTryAgainText } from "@/lib/text";

export function EmptyMonth() {
  const { month } = useMonth();
  const { add, addSalary } = useAddToMonth();

  return (
    <Card>
      <EmptyState
        icon={ReceiptText}
        title={`Nothing in ${formatMonth(month)} yet`}
        description="Add your salary first, then what you spend."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={addSalary}>Add salary</Button>
            <Button variant="secondary" onClick={() => add("spent")}>
              Add expense
            </Button>
          </div>
        }
      />
    </Card>
  );
}

export function TransactionsError() {
  return (
    <Card role="alert">
      <EmptyState
        icon={CloudOff}
        title="We couldn't load your transactions"
        description={`They are safe. ${getTryAgainText()}`}
        action={
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        }
      />
    </Card>
  );
}
