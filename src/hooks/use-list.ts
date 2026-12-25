import { query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useUser } from "@/hooks/use-auth";
import { getUserCollection, listenToList } from "@/lib/firestore";

export type Range = { from: string; to: string };

type List<Item> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: Item[] };

export function useList<Item>(
  name: "transactions" | "budgets",
  field: "month" | "goalId" | "refundOf",
  range: Range | null,
): List<Item> {
  const { uid } = useUser();
  const from = range?.from;
  const to = range?.to;
  const [list, setList] = useState<Range & { result: List<Item> }>();

  useEffect(() => {
    if (!from || !to) return;

    return listenToList<Item>(
      query(
        getUserCollection(uid, name),
        where(field, ">=", from),
        where(field, "<=", to),
      ),
      (items) => setList({ from, to, result: { status: "ready", items } }),
      () => setList({ from, to, result: { status: "error" } }),
    );
  }, [uid, name, field, from, to]);

  if (!range) return { status: "ready", items: [] };
  if (list && list.from === from && list.to === to) return list.result;
  return { status: "loading" };
}
