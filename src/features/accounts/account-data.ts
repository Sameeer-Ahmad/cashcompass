import { getDocsFromServer, limit, query, where } from "firebase/firestore";
import { deleteItem, getUserCollection } from "@/lib/firestore";

// Its transactions need it, so only an unused account is deleted.
export async function deleteUnusedAccount(uid: string, id: string) {
  const uses = await Promise.all(
    (["transactions", "scheduledTransactions"] as const).flatMap((name) =>
      ["accountId", "toAccountId"].map((field) =>
        getDocsFromServer(
          query(getUserCollection(uid, name), where(field, "==", id), limit(1)),
        ),
      ),
    ),
  );
  if (uses.some(({ empty }) => !empty)) return false;
  await deleteItem(uid, "accounts", id);
  return true;
}
