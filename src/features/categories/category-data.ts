import {
  doc,
  getDocsFromServer,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import type { Category } from "@/lib/categories";
import { db, deleteItem, getUserCollection } from "@/lib/firestore";

export function saveCategoryOrder(uid: string, categories: Category[]) {
  const batch = writeBatch(db);
  for (const { id, order } of categories)
    batch.update(doc(getUserCollection(uid, "categories"), id), {
      order,
      updatedAt: serverTimestamp(),
    });
  return batch.commit();
}

// Transactions need their category, so only an unused one is deleted.
export async function deleteUnusedCategory(uid: string, id: string) {
  const uses = await Promise.all(
    (["transactions", "scheduledTransactions"] as const).map((name) =>
      getDocsFromServer(
        query(
          getUserCollection(uid, name),
          where("categoryId", "==", id),
          limit(1),
        ),
      ),
    ),
  );
  if (uses.some(({ empty }) => !empty)) return false;
  await deleteItem(uid, "categories", id);
  return true;
}
