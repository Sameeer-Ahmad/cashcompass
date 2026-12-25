import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db, getUserCollection } from "@/lib/firestore";

// Without an amount, the category goes back to its usual limit.
export type LimitChange = { categoryId: string; amountInPaise?: number | null };

export function saveMonthLimits(
  uid: string,
  month: string,
  changes: LimitChange[],
) {
  const batch = writeBatch(db);
  for (const { categoryId, amountInPaise } of changes) {
    const limitRef = doc(
      getUserCollection(uid, "budgets"),
      `${month}_${categoryId}`,
    );
    if (amountInPaise === undefined) batch.delete(limitRef);
    else
      batch.set(limitRef, {
        month,
        categoryId,
        amountInPaise,
        updatedAt: serverTimestamp(),
      });
  }
  return batch.commit();
}

export function saveUsualLimits(uid: string, changes: LimitChange[]) {
  const batch = writeBatch(db);
  for (const { categoryId, amountInPaise = null } of changes)
    batch.update(doc(getUserCollection(uid, "categories"), categoryId), {
      monthlyLimitInPaise: amountInPaise,
      updatedAt: serverTimestamp(),
    });
  return batch.commit();
}
