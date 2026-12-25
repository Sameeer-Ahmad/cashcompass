import { createContext, useContext } from "react";
import { formatExactRupees, formatRupees } from "@/lib/money";

// Setting up an account happens outside the provider, where amounts are always shown.
export const AmountsContext = createContext({
  isHidden: false,
  toggle: () => {},
  formatAmount: formatRupees,
  formatExactAmount: formatExactRupees,
});

export function useAmounts() {
  return useContext(AmountsContext);
}
