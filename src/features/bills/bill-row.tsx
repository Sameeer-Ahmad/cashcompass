import { CircleCheck, Ellipsis, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import {
  getDueLabel,
  getPayDate,
  type Bill,
  type BillStatus,
} from "@/lib/bills";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/dates";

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
        <p className="truncate font-medium">{bill.name}</p>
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
  menuItems,
}: {
  status: BillStatus;
  menuItems: MenuItems;
}) {
  const { today } = useMonth();
  const { categories } = useUserData();
  const { openNew, openEdit } = useTransactionDialog();
  const { bill, billDate, dueDate, state, payment } = status;
  const category = categories.find(({ id }) => id === bill.categoryId);

  if (payment)
    return (
      <BillRow
        bill={bill}
        amountInPaise={payment.amountInPaise}
        menuItems={menuItems}
        detail={
          <button
            type="button"
            onClick={() => openEdit(payment)}
            className="-my-3 flex min-h-11 cursor-pointer items-center gap-1.5 text-left underline-offset-4 hover:underline"
          >
            <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
            Paid on {formatShortDate(payment.date)}
          </button>
        }
      />
    );

  // The amount and note can still be changed before it's saved.
  function markAsPaid() {
    openNew({
      kind: category?.type === "savings" ? "saved" : "spent",
      amountInPaise: bill.amountInPaise,
      date: getPayDate(status, today),
      categoryId: bill.categoryId,
      note: bill.name === category?.name ? "" : bill.name,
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
        <Button
          variant="secondary"
          onClick={markAsPaid}
          aria-label={`Mark ${bill.name} as paid`}
          className="max-sm:w-full"
        >
          Mark as paid
        </Button>
      }
    />
  );
}
