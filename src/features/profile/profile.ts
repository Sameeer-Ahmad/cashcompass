import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firestore";

type ProfileDetails = { name: string; monthlyIncomeInPaise: number | null };

// firestore.rules checks the same limits.
export const maxNameLength = 100;
export const maxIncomeInPaise = 100_000_000_000;

export async function hasProfile(uid: string) {
  const profile = await getDoc(doc(db, "users", uid));
  return profile.exists();
}

export async function createProfile(uid: string, details: ProfileDetails) {
  const profileRef = doc(db, "users", uid);

  await runTransaction(db, async (transaction) => {
    const profile = await transaction.get(profileRef);
    // Another tab may have finished onboarding first, so keep what it saved.
    if (profile.exists()) return;

    transaction.set(profileRef, {
      ...details,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}
