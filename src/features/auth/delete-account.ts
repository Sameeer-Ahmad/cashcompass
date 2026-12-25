import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  updateCurrentUser,
  type User,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore/lite";
import { signInApp, signInAuth } from "@/features/auth/sign-in";
import { auth, isEmulatorMode } from "@/lib/firebase";
import { userCollections } from "@/lib/firestore";

const batchSize = 400;

// Other tabs log out as soon as the profile is gone, and that logs out this one
// too. The separate sign-in instance stays logged in until everything is deleted.
// Without a live connection, each request either works or fails, so a bad network
// can't leave this waiting forever.
const db = getFirestore(signInApp);
if (isEmulatorMode) connectFirestoreEmulator(db, "127.0.0.1", 8080);

// firestore.rules only allows this right after they confirm who they are.
export async function confirmIdentity(user: User, password?: string) {
  await updateCurrentUser(signInAuth, user);
  const current = signInAuth.currentUser!;
  if (password === undefined)
    await reauthenticateWithPopup(current, new GoogleAuthProvider());
  else
    await reauthenticateWithCredential(
      current,
      EmailAuthProvider.credential(current.email!, password),
    );
}

async function deleteCollection(uid: string, name: string) {
  const some = query(collection(db, "users", uid, name), limit(batchSize));
  let count: number;
  do {
    const items = await getDocs(some);
    count = items.size;
    const batch = writeBatch(db);
    for (const item of items.docs) batch.delete(item.ref);
    await batch.commit();
  } while (count === batchSize);
}

function clearDeviceData(uid: string) {
  try {
    for (const key of Object.keys(localStorage))
      if (key.endsWith(`:${uid}`)) localStorage.removeItem(key);
  } catch {
    // The browser blocks storage, so there's nothing to clear.
  }
}

// The login goes last, so they can try again if something fails on the way.
export async function deleteAccount() {
  const user = signInAuth.currentUser!;
  // Other devices log out without a profile, and firestore.rules refuses
  // anything they still try to save.
  const batch = writeBatch(db);
  batch.set(doc(db, "deletedAccounts", user.uid), {
    deletedAt: serverTimestamp(),
  });
  batch.delete(doc(db, "users", user.uid));
  await batch.commit();
  await Promise.all(
    userCollections.map((name) => deleteCollection(user.uid, name)),
  );
  await deleteUser(user);
  await signOut(auth);
  clearDeviceData(user.uid);
}
