import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import type { WeekStart } from "@/lib/dates";
import { db, getUserCollection } from "@/lib/firestore";
import type { Payday } from "@/lib/payday";
import type { PlanTargets } from "@/lib/plan";
import type { TransactionDetails } from "@/lib/transactions";

export type CardMode = "purchases" | "bill";

export type Profile = {
  name: string;
  monthlyIncomeInPaise: number | null;
  payday: Payday;
  weekStart: WeekStart;
  cardMode: CardMode;
  // Their own targets. Without them, the app suggests some.
  plan: PlanTargets | null;
};

// Accounts made before these settings existed don't have them saved.
export const defaultSettings = {
  payday: "start",
  weekStart: "monday",
  cardMode: "purchases",
  plan: null,
} satisfies Partial<Profile>;

// firestore.rules checks the same limit.
const maxNameLength = 100;

export function getNameError(name: string) {
  if (!name) return "Enter your name.";
  if (name.length > maxNameLength)
    return `Use at most ${maxNameLength} characters.`;
}

export async function getAccountStatus(uid: string) {
  const profile = await getDoc(doc(db, "users", uid));
  if (profile.exists()) return "ready";
  // Deleting it stopped halfway, such as when the internet went away.
  const deleted = await getDoc(doc(db, "deletedAccounts", uid));
  return deleted.exists() ? "deleting" : "onboarding";
}

export async function createProfile(
  uid: string,
  details: Profile,
  salary?: TransactionDetails,
) {
  const profileRef = doc(db, "users", uid);

  await runTransaction(db, async (transaction) => {
    const profile = await transaction.get(profileRef);
    // Another tab may have finished onboarding first, so keep what it saved.
    if (profile.exists()) return;

    const times = {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    transaction.set(profileRef, { ...details, ...times });
    if (salary)
      transaction.set(doc(getUserCollection(uid, "transactions")), {
        ...salary,
        ...times,
      });
  });
}

export function updateProfile(uid: string, changes: Partial<Profile>) {
  return updateDoc(doc(db, "users", uid), {
    ...changes,
    updatedAt: serverTimestamp(),
  });
}
