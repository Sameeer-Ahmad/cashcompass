import { CircleCheck, Ellipsis, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { PayBillDialog } from "@/features/bills/pay-bill-dialog";
import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { isActive } from "@/lib/accounts";
import {
  getCardsToPay,
  getDueLabel,
  getPayDate,
  type Bill,
  type BillStatus,
} from "@/lib/bills";
import { cn } from "@/lib/cn";
import { formatShortDate, getMonth } from "@/lib/dates";
import type { Transaction } from "@/lib/transactions";

type MenuItems = { label: string; icon: LucideIcon; onSelect: () => void }[];

export function BillRow({
  bill,
  amountInPaise = bill.amountInPaise,
  detail,
  action,
  menuItems,
}: {
  bill: Bill;
  amountInPaise?: number;
  detail: ReactNode;
  action?: ReactNode;
  menuItems: MenuItems;
}) {
  const { categories } = useUserData();
  const category = categories.find(({ id }) => id === bill.categoryId);

  return (
    <li className="flex flex-wrap items-center gap-x-3 py-3 tabular-nums">
      <CategoryBadge name={category?.icon} type={category?.type} />
      <div className="min-w-0 flex-1">
        <p className="wrap-anywhere font-medium">{bill.name}</p>
        <div className="text-sm text-muted">{detail}</div>
      </div>
      <p className="font-semibold">
        <Amount paise={amountInPaise} exact />
      </p>
      {action && (
        <div className="max-sm:order-1 max-sm:w-full max-sm:pt-2 max-sm:pl-13">
          {action}
        </div>
      )}
      <Menu
        label={`More for ${bill.name}`}
        trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
        items={menuItems}
        className="-mr-3"
      />
    </li>
  );
}

export function BillStatusRow({
  status,
  payment,
  possiblePayments,
  onPickPayment,
  menuItems,
}: {
  status: BillStatus;
  payment?: Transaction;
  possiblePayments: Transaction[];
  onPickPayment: (payment: Transaction) => void;
  menuItems: MenuItems;
}) {
  const { today } = useMonth();
  const { categories, accounts } = useUserData();
  const { openNew, openEdit } = useTransactionDialog();
  const [isPaying, setIsPaying] = useState(false);
  const { bill, billDate, dueDate, state } = status;
  const category = categories.find(({ id }) => id === bill.categoryId);

  if (state === "paid")
    return (
      <BillRow
        bill={bill}
        amountInPaise={payment?.amountInPaise}
        menuItems={menuItems}
        detail={
          <button
            type="button"
            disabled={!payment}
            onClick={() => payment && openEdit(payment)}
            className="-my-3 flex min-h-11 items-center gap-1.5 text-left underline-offset-4 enabled:cursor-pointer enabled:hover:underline"
          >
            <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
            {payment ? `Paid on ${formatShortDate(payment.date)}` : "Paid"}
          </button>
        }
      />
    );

  // The amount and note can still be changed before it's saved.
  function addPayment() {
    const cards = getCardsToPay(bill, accounts);
    // What was bought with a card in Accounts already counts, so paying it back
    // is a transfer.
    const paysCard = cards.length > 0 && accounts.filter(isActive).length > 1;
    const spendingKind = category?.type === "savings" ? "saved" : "spent";
    openNew({
      kind: paysCard ? "transfer" : spendingKind,
      toAccountId: cards.length === 1 ? cards[0].id : undefined,
      amountInPaise: bill.amountInPaise,
      date: getPayDate(dueDate, today),
      categoryId: bill.categoryId,
      note: bill.name === category?.name ? "" : bill.name,
      billLink: { billId: bill.id, billMonth: getMonth(dueDate) },
    });
  }

  return (
    <BillRow
      bill={bill}
      menuItems={menuItems}
      detail={
        <p>
          <span
            className={cn(
              state === "overdue" && "font-semibold text-danger",
              dueDate === today && "font-semibold text-warning",
            )}
          >
            {state === "overdue" && "Overdue. "}
            {getDueLabel(dueDate, today)}
          </span>
          {billDate &&
            billDate > today &&
            ` · Bill comes on ${formatShortDate(billDate)}`}
        </p>
      }
      action={
        <>
          <Button
            variant="secondary"
            onClick={() =>
              possiblePayments.length > 0 ? setIsPaying(true) : addPayment()
            }
            aria-label={`Mark ${bill.name} as paid`}
            className="max-sm:w-full"
          >
            Mark as paid
          </Button>
          {isPaying && (
            <PayBillDialog
              billName={bill.name}
              payments={possiblePayments}
              onPick={(payment) => {
                setIsPaying(false);
                onPickPayment(payment);
              }}
              onAddNew={addPayment}
              onClose={() => setIsPaying(false)}
            />
          )}
        </>
      }
    />
  );
}
