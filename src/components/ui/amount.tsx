import { useAmounts } from "@/hooks/use-amounts";
import { formatExactRupees, formatRupees, hiddenAmount } from "@/lib/money";

type AmountProps = {
  paise: number;
  // Shows paise when there are any. Totals leave them out.
  exact?: boolean;
};

export function Amount({ paise, exact }: AmountProps) {
  const { isHidden } = useAmounts();

  if (isHidden)
    return (
      <span className="relative whitespace-nowrap">
        <span aria-hidden>{hiddenAmount}</span>
        <span className="sr-only">hidden amount</span>
      </span>
    );
  return exact ? formatExactRupees(paise) : formatRupees(paise);
}
