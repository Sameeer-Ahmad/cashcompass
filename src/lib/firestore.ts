import type { FirebaseApp } from "firebase/app";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Query,
} from "firebase/firestore";
import { app, isEmulatorMode } from "@/lib/firebase";

export function createDb(app: FirebaseApp) {
  const db = getFirestore(app);
  if (isEmulatorMode) connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return db;
}

export const db = createDb(app);

// Deleting an account empties all of these.
export const userCollections = [
  "transactions",
  "categories",
  "paymentMethods",
  "budgets",
  "goals",
  "bills",
  "billPayments",
] as const;

type UserCollection = (typeof userCollections)[number];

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

export function deleteItems(uid: string, items: Item[]) {
  const batch = writeBatch(db);
  for (const { name, id } of items)
    batch.delete(doc(getUserCollection(uid, name), id));
  return batch.commit();
}

export function listenToList<Item>(
  query: Query,
  onItems: (items: Item[]) => void,
  onError: () => void,
) {
  let isComplete = false;

  return onSnapshot(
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
}
