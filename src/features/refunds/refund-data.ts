import {
  doc,
  getDocsFromServer,
  increment,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, getUserCollection } from "@/lib/firestore";
import type {
  Expense,
  ExpenseDetails,
  Refund,
  RefundDetails,
} from "@/lib/transactions";

function getRef(uid: string, id: string) {
  return doc(getUserCollection(uid, "transactions"), id);
}

// Both are saved, or neither. firestore.rules checks that they still match, so
// a second tab can't refund more than the expense.
function saveWithExpense(
  uid: string,
  { id, refundOf }: Pick<Refund, "id" | "refundOf">,
  changeInPaise: number,
  batch: ReturnType<typeof writeBatch>,
) {
  batch.update(getRef(uid, refundOf), {
    refundedInPaise: increment(changeInPaise),
    lastRefundId: id,
    updatedAt: serverTimestamp(),
  });
  return batch.commit();
}

export function createRefund(uid: string, id: string, details: RefundDetails) {
  const { refundOf, amountInPaise } = details;
  const batch = writeBatch(db);
  batch.set(getRef(uid, id), {
    ...details,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return saveWithExpense(uid, { id, refundOf }, amountInPaise, batch);
}

export function updateRefund(
  uid: string,
  refund: Refund,
  details: RefundDetails,
) {
  const batch = writeBatch(db);
  batch.update(getRef(uid, refund.id), {
    ...details,
    updatedAt: serverTimestamp(),
  });
  const change = details.amountInPaise - refund.amountInPaise;
  return saveWithExpense(uid, refund, change, batch);
}

export function deleteRefund(
  uid: string,
  refund: Pick<Refund, "id" | "refundOf" | "amountInPaise">,
) {
  const batch = writeBatch(db);
  batch.delete(getRef(uid, refund.id));
  return saveWithExpense(uid, refund, -refund.amountInPaise, batch);
}

export async function getRefunds(uid: string, expenseId: string) {
  const refunds = await getDocsFromServer(
    query(
      getUserCollection(uid, "transactions"),
      where("refundOf", "==", expenseId),
    ),
  );
  return refunds.docs.map(
    (item) => ({ ...item.data(), id: item.id }) as Refund,
  );
}

// Its refunds move to a new category together with it.
export async function updateExpense(
  uid: string,
  { id, refundedInPaise }: Expense,
  details: ExpenseDetails,
) {
  const { categoryId } = details;
  const batch = writeBatch(db);
  if (refundedInPaise > 0)
    for (const refund of await getRefunds(uid, id))
      if (refund.categoryId !== categoryId)
        batch.update(getRef(uid, refund.id), {
          categoryId,
          updatedAt: serverTimestamp(),
        });
  // The total is sent along, so this fails if it changed in the meantime.
  batch.update(getRef(uid, id), {
    ...details,
    refundedInPaise,
    updatedAt: serverTimestamp(),
  });
  return batch.commit();
}
