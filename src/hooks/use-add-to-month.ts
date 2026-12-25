import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { getFirstDay, getLastDay } from "@/lib/dates";
import { getPayday } from "@/lib/payday";
import type { TransactionKind } from "@/lib/transactions";

export function useAddToMonth() {
  const { month, today, thisMonth } = useMonth();
  const { openNew } = useTransactionDialog();
  const { monthlyIncomeInPaise, payday } = useUserData().profile;

  function getDate() {
    if (month === thisMonth) return today;
    return month < thisMonth ? getLastDay(month) : getFirstDay(month);
  }

  return {
    add: (kind: TransactionKind) => openNew({ kind, date: getDate() }),
    addSalary: () =>
      openNew({
        kind: "received",
        amountInPaise: monthlyIncomeInPaise ?? undefined,
        date: getPayday(month, payday),
        month,
      }),
  };
}
