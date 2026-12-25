import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useUser } from "@/hooks/use-auth";
import { useList } from "@/hooks/use-list";
import { getUserCollection } from "@/lib/firestore";
import { readTransaction, type Expense, type Refund } from "@/lib/transactions";

type Refunds =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; expense: Expense; refunds: Refund[] };

// An expense with everything that came back from it, newest first.
export function useRefunds(expenseId: string): Refunds {
  const { uid } = useUser();
  const [expense, setExpense] = useState<Expense | null>();
  const list = useList<Refund>("transactions", "refundOf", {
    from: expenseId,
    to: expenseId,
  });

  useEffect(
    () =>
      onSnapshot(
        doc(getUserCollection(uid, "transactions"), expenseId),
        (snapshot) => {
          if (snapshot.exists())
            setExpense(
              readTransaction({
                ...snapshot.data({ serverTimestamps: "estimate" }),
                id: snapshot.id,
              } as Expense),
            );
          else if (!snapshot.metadata.fromCache || !navigator.onLine)
            setExpense(null);
        },
        () => setExpense(null),
      ),
    [uid, expenseId],
  );

  if (list.status === "error" || expense === null) return { status: "error" };
  if (list.status === "loading" || !expense) return { status: "loading" };
  return {
    status: "ready",
    expense,
    refunds: list.items
      .map(readTransaction)
      .toSorted((a, b) => b.date.localeCompare(a.date)),
  };
}
