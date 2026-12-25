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

// Past transactions need their category, so only an unused one is deleted.
export async function deleteUnusedCategory(uid: string, id: string) {
  const uses = await getDocsFromServer(
    query(
      getUserCollection(uid, "transactions"),
      where("categoryId", "==", id),
      limit(1),
    ),
  );
  if (!uses.empty) return false;
  await deleteItem(uid, "categories", id);
  return true;
}
