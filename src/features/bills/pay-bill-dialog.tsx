import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { closeDialog } from "@/hooks/use-modal";
import { useUserData } from "@/hooks/use-user-data";
import type { Expense } from "@/lib/bills";
import { formatDate } from "@/lib/dates";
import { getTransactionTitle } from "@/lib/transactions";

type PayBillDialogProps = {
  billName: string;
  payments: Expense[];
  onPick: (payment: Expense) => void;
  onAddNew: () => void;
  onClose: () => void;
};

export function PayBillDialog({
  billName,
  payments,
  onPick,
  onAddNew,
  onClose,
}: PayBillDialogProps) {
  const { categories } = useUserData();

  return (
    <Dialog title={`Mark ${billName} as paid`} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        <h3 className="font-medium">Did you already add this payment?</h3>
        <p className="mt-1 text-sm text-muted">
          Pick it here, so it isn't counted twice.
        </p>
        <ul className="mt-3 divide-y divide-border">
          {payments.map((payment) => (
            <li key={payment.id}>
              <button
                type="button"
                onClick={(event) => {
                  closeDialog(event.currentTarget);
                  onPick(payment);
                }}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left tabular-nums hover:bg-foreground/5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {payment.note || getTransactionTitle(payment, categories)}
                  </span>
                  <span className="block text-sm text-muted">
                    {formatDate(payment.date)}
                  </span>
                </span>
                <span className="font-semibold">
                  <Amount paise={payment.amountInPaise} exact />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-border p-4 md:px-6">
        <Button
          className="w-full"
          onClick={(event) => {
            closeDialog(event.currentTarget);
            onAddNew();
          }}
        >
          No, add a new payment
        </Button>
      </div>
    </Dialog>
  );
}
