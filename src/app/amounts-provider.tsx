import { useState, type ReactNode } from "react";
import { AmountsContext } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { formatExactRupees, formatRupees, hiddenAmount } from "@/lib/money";

function readIsHidden(key: string) {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

// Amounts stay hidden or shown until this person changes it.
export function AmountsProvider({ children }: { children: ReactNode }) {
  const key = `amounts-hidden:${useUser().uid}`;
  const [isHidden, setIsHidden] = useState(() => readIsHidden(key));

  function toggle() {
    setIsHidden(!isHidden);
    try {
      localStorage.setItem(key, String(!isHidden));
    } catch {
      // The browser blocks storage, so the choice lasts until the next reload.
    }
  }

  return (
    <AmountsContext
      value={{
        isHidden,
        toggle,
        formatAmount: isHidden ? () => hiddenAmount : formatRupees,
        formatExactAmount: isHidden ? () => hiddenAmount : formatExactRupees,
      }}
    >
      {children}
    </AmountsContext>
  );
}
