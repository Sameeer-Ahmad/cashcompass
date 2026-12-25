import { Amount } from "@/components/ui/amount";
import type { AccountType } from "@/lib/accounts";
import { cn } from "@/lib/cn";

type AccountBalanceProps = {
  type: AccountType;
  balance: number;
  className?: string;
};

// A card shows what's owed, instead of a balance below zero.
export function AccountBalance({
  type,
  balance,
  className,
}: AccountBalanceProps) {
  const isCard = type === "card";

  function getLabel() {
    if (!isCard) return "Balance";
    return balance > 0 ? "Paid in advance" : "You owe";
  }

  return (
    <span className="block min-w-0">
      <span className="block text-sm text-muted">{getLabel()}</span>
      <span
        className={cn(
          "block font-bold tracking-tight wrap-anywhere",
          !isCard && balance < 0 && "text-danger",
          className,
        )}
      >
        <Amount paise={isCard ? Math.abs(balance) : balance} exact />
      </span>
    </span>
  );
}
