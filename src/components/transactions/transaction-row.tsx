import { Check, Ellipsis, Pencil, Trash2, Undo2 } from "lucide-react";
import { TransactionBadge } from "@/components/transactions/transaction-badge";
import { Amount } from "@/components/ui/amount";
import { Menu } from "@/components/ui/menu";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { getBalanceChange } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { formatMonthName, getMonth } from "@/lib/dates";
import {
  getSign,
  getToAccountId,
  getTransactionTitle,
  type Transaction,
} from "@/lib/transactions";

const columnsClass =
  "xl:grid xl:grid-cols-[1fr_1fr_1fr_minmax(9rem,auto)] xl:gap-6";

type TransactionRowProps = {
  transaction: Transaction;
  // For short lists. The full list has columns and shows the day itself.
  day?: string;
  accountId?: string;
  // Shows a tick box, unless it's undefined.
  isPicked?: boolean;
  onPick?: (id: string) => void;
};

export function TransactionRow({
  transaction,
  day,
  accountId,
  isPicked,
  onPick,
}: TransactionRowProps) {
  const { categories, paymentMethods, accounts } = useUserData();
  const { openEdit, openRefunds, confirmDelete } = useTransactionDialog();
  const title = getTransactionTitle(transaction, categories);
  const hasColumns = day === undefined;
  const hasTickBox = isPicked !== undefined;

  let sign = getSign(transaction, categories);

  const getAccountName = (id: string | null) =>
    accounts.find((account) => account.id === id)?.name;
  const toId = getToAccountId(transaction);
  const from = getAccountName(transaction.accountId);
  const to = getAccountName(toId);

  function getPlace() {
    const method =
      transaction.type === "expense" &&
      paymentMethods.find(({ id }) => id === transaction.paymentMethodId)?.name;
    if (accountId && toId === accountId) return from ? `From ${from}` : method;
    if (accountId) return to ? `To ${to}` : method;
    if (from && to) return `${from} to ${to}`;
    return to ? `To ${to}` : (from ?? method);
  }

  const place = getPlace();
  const note = [
    transaction.month !== getMonth(transaction.date) &&
      `For ${formatMonthName(transaction.month)}`,
    transaction.note,
  ]
    .filter(Boolean)
    .join(" · ");

  const { amountInPaise } = transaction;
  const refunded =
    transaction.type === "expense" ? transaction.refundedInPaise : 0;
  // Money put away isn't spent, so there's nothing to refund.
  const canRefund = transaction.type === "expense" && sign === "−";

  if (accountId)
    sign = getBalanceChange(transaction, accountId) > 0 ? "+" : "−";

  return (
    <li className="flex items-center">
      <button
        type="button"
        role={hasTickBox ? "checkbox" : undefined}
        aria-checked={isPicked}
        onClick={() =>
          hasTickBox ? onPick?.(transaction.id) : openEdit(transaction)
        }
        className={cn(
          "flex min-h-16 xl:min-h-14 min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-3 rounded-lg px-2 py-2 text-left hover:bg-foreground/5",
          hasColumns && columnsClass,
        )}
      >
        <span className="flex min-w-0 flex-1 basis-44 items-center gap-3">
          {hasTickBox && (
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded border-2",
                isPicked
                  ? "border-primary bg-primary text-on-primary"
                  : "border-muted",
              )}
            >
              {isPicked && <Check className="size-3.5" strokeWidth={3} />}
            </span>
          )}
          <TransactionBadge transaction={transaction} />
          <span className="min-w-0 wrap-anywhere">
            <span className="block font-medium">{title}</span>
            <span
              className={cn(
                "block text-xs text-muted",
                hasColumns && "xl:hidden",
              )}
            >
              {[day, place, note].filter(Boolean).join(" · ")}
            </span>
          </span>
        </span>
        {hasColumns &&
          [note, place].map((text, index) => (
            <span
              key={index}
              className="text-xs text-muted wrap-anywhere max-xl:hidden"
            >
              {text}
            </span>
          ))}
        <span
          className={cn(
            "ml-auto text-right font-semibold whitespace-nowrap tabular-nums",
            sign === "+" && "text-success",
          )}
        >
          {sign}
          <Amount paise={amountInPaise} exact />
          {refunded > 0 && (
            <span className="block text-xs font-medium text-success">
              {refunded === amountInPaise ? (
                "Refunded"
              ) : (
                <>
                  <Amount paise={refunded} exact /> refunded
                </>
              )}
            </span>
          )}
        </span>
      </button>
      {hasTickBox ? (
        <span className="w-11 max-xl:hidden" />
      ) : (
        <Menu
          label={`More for ${title}`}
          trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
          items={[
            {
              label: "Edit",
              icon: Pencil,
              onSelect: () => openEdit(transaction),
            },
            ...(canRefund
              ? [
                  {
                    label: refunded > 0 ? "Refunds" : "Add refund",
                    icon: Undo2,
                    onSelect: () => openRefunds(transaction.id),
                  },
                ]
              : []),
            {
              label: "Delete",
              icon: Trash2,
              onSelect: () => confirmDelete(transaction),
            },
          ]}
        />
      )}
    </li>
  );
}

export function TransactionColumns() {
  return (
    <div aria-hidden className="flex py-2 text-xs text-muted max-xl:hidden">
      <span className="w-32 px-2">Date</span>
      <span className={cn("flex-1 px-2", columnsClass)}>
        <span>Category</span>
        <span>Note</span>
        <span>Paid with</span>
        <span className="text-right">Amount</span>
      </span>
      <span className="w-11" />
    </div>
  );
}
