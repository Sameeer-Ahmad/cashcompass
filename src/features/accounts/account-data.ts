import { getDocsFromServer, limit, query, where } from "firebase/firestore";
import { deleteItem, getUserCollection } from "@/lib/firestore";

// Its transactions need it, so only an unused account is deleted.
export async function deleteUnusedAccount(uid: string, id: string) {
  const uses = await Promise.all(
    ["accountId", "toAccountId"].map((field) =>
      getDocsFromServer(
        query(
          getUserCollection(uid, "transactions"),
          where(field, "==", id),
          limit(1),
        ),
      ),
    ),
  );
  if (uses.some(({ empty }) => !empty)) return false;
  await deleteItem(uid, "accounts", id);
  return true;
}
