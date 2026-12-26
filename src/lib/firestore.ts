import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  initializeFirestore,
  memoryLocalCache,
  memoryLruGarbageCollector,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Query,
} from "firebase/firestore";
import { app, isEmulatorMode } from "@/lib/firebase";

// Keeps what was loaded until the tab closes, so going back to a page only reads
// what changed.
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache({
    garbageCollector: memoryLruGarbageCollector(),
  }),
});
if (isEmulatorMode) connectFirestoreEmulator(db, "127.0.0.1", 8080);

// Deleting an account empties all of these.
export const userCollections = [
  "transactions",
  "categories",
  "paymentMethods",
  "budgets",
  "goals",
  "bills",
  "billPayments",
  "accounts",
  "scheduledTransactions",
  "occurrences",
  "aiResults",
] as const;

type UserCollection = (typeof userCollections)[number];

// Firestore saves at most 500 changes at once.
const batchSize = 250;

export function getUserCollection(uid: string, name: UserCollection) {
  return collection(db, "users", uid, name);
}

export function getNewId(uid: string, name: UserCollection) {
  return doc(getUserCollection(uid, name)).id;
}

export function createItem(
  uid: string,
  name: UserCollection,
  id: string,
  details: object,
) {
  return setDoc(doc(getUserCollection(uid, name), id), {
    ...details,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function updateItem(
  uid: string,
  name: UserCollection,
  id: string,
  changes: object,
) {
  return updateDoc(doc(getUserCollection(uid, name), id), {
    ...changes,
    updatedAt: serverTimestamp(),
  });
}

export function deleteItem(uid: string, name: UserCollection, id: string) {
  return deleteDoc(doc(getUserCollection(uid, name), id));
}

type Item = { name: UserCollection; id: string };

// All of them are saved, or none.
export function createItems(
  uid: string,
  items: (Item & { details: object })[],
) {
  const batch = writeBatch(db);
  for (const { name, id, details } of items)
    batch.set(doc(getUserCollection(uid, name), id), {
      ...details,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  return batch.commit();
}

export async function updateItems(
  uid: string,
  name: UserCollection,
  ids: string[],
  changes: object,
) {
  for (let start = 0; start < ids.length; start += batchSize) {
    const batch = writeBatch(db);
    for (const id of ids.slice(start, start + batchSize))
      batch.update(doc(getUserCollection(uid, name), id), {
        ...changes,
        updatedAt: serverTimestamp(),
      });
    await batch.commit();
  }
}

export function deleteItems(uid: string, items: Item[]) {
  const batch = writeBatch(db);
  for (const { name, id } of items)
    batch.delete(doc(getUserCollection(uid, name), id));
  return batch.commit();
}

const maxWaitMs = 10_000;

export function listenToList<Item>(
  query: Query,
  onItems: (items: Item[]) => void,
  onError: () => void,
) {
  let isComplete = false;

  // Firestore keeps trying without an error. If the answer still comes, the list
  // is shown after all.
  const timer = setTimeout(() => {
    if (!isComplete) onError();
  }, maxWaitMs);

  const stop = onSnapshot(
    query,
    { includeMetadataChanges: true },
    (snapshot) => {
      // Until the server answers, the list may only have what other pages loaded.
      if (!snapshot.metadata.fromCache) isComplete = true;
      if (!isComplete) {
        if (!navigator.onLine) onError();
        return;
      }

      onItems(
        snapshot.docs.map(
          (item) =>
            ({
              ...item.data({ serverTimestamps: "estimate" }),
              id: item.id,
            }) as Item,
        ),
      );
    },
    onError,
  );

  return () => {
    clearTimeout(timer);
    stop();
  };
}
