import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { Menu } from "@/components/ui/menu";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import type { CategoryType } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { formatMonthName, getMonth } from "@/lib/dates";
import {
  getTransactionTitle,
  incomeSources,
  type Transaction,
} from "@/lib/transactions";

type TransactionRowProps = {
  transaction: Transaction;
  // For short lists. The full list has columns and shows the day itself.
  day?: string;
};

export function TransactionRow({ transaction, day }: TransactionRowProps) {
  const { categories, paymentMethods } = useUserData();
  const { openEdit, confirmDelete } = useTransactionDialog();
  const title = getTransactionTitle(transaction, categories);
  const hasColumns = day === undefined;

  let icon: string | undefined;
  let type: CategoryType | undefined;
  let sign = "";
  let source: string | undefined;

  if (transaction.type === "income") {
    icon = incomeSources[transaction.source].icon;
    sign = "+";
    source =
      transaction.month === getMonth(transaction.date)
        ? "Income"
        : `For ${formatMonthName(transaction.month)}`;
  } else {
    const category = categories.find(({ id }) => id === transaction.categoryId);
    icon = category?.icon;
    type = category?.type;
    // Money put away is still theirs, so it isn't shown as a loss.
    if (type !== "savings") sign = "−";
    source = paymentMethods.find(
      ({ id }) => id === transaction.paymentMethodId,
    )?.name;
  }

  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={() => openEdit(transaction)}
        className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-foreground/5"
      >
        <CategoryBadge
          name={icon}
          type={transaction.type === "income" ? "income" : type}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="block truncate text-sm text-muted">
            <span className={cn(hasColumns && "lg:hidden")}>
              {[day, source, transaction.note].filter(Boolean).join(" · ")}
            </span>
            {hasColumns && (
              <span className="max-lg:hidden">{transaction.note}</span>
            )}
          </span>
        </span>
        {hasColumns && (
          <span className="w-36 truncate text-sm text-muted max-lg:hidden">
            {source}
          </span>
        )}
        <span
          className={cn(
            "font-semibold tabular-nums",
            hasColumns && "lg:min-w-32 lg:text-right",
            transaction.type === "income" && "text-success",
          )}
        >
          {sign}
          <Amount paise={transaction.amountInPaise} exact />
        </span>
      </button>
      <Menu
        label={`More for ${title}`}
        trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
        items={[
          {
            label: "Edit",
            icon: Pencil,
            onSelect: () => openEdit(transaction),
          },
          {
            label: "Delete",
            icon: Trash2,
            onSelect: () => confirmDelete(transaction),
          },
        ]}
      />
    </li>
  );
}
