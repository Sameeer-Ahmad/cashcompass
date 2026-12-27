import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type DocumentSnapshot } from "firebase-admin/firestore";
import { maxRequestsPerDay } from "../src/lib/ai.js";

// Keep this below the daily limit of the Gemini key, which everyone shares.
const maxForEveryone = 200;

export function isUsageSetUp() {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIRESTORE_EMULATOR_HOST,
  );
}

function getDatabase() {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  const key = process.env.FIREBASE_SERVICE_ACCOUNT;
  const app =
    getApps()[0] ??
    initializeApp(
      // The local test database needs no key.
      key ? { projectId, credential: cert(JSON.parse(key)) } : { projectId },
    );
  return getFirestore(app);
}

// Adds one to today's AI requests, or says which limit is reached. Only the
// server can open these counts, because firestore.rules doesn't list them.
export async function countRequest(uid: string) {
  // Google starts its daily limit again at midnight in California.
  const day = new Date().toLocaleDateString("en-IN", {
    timeZone: "America/Los_Angeles",
  });
  const getCount = (counter: DocumentSnapshot): number =>
    counter.get("day") === day ? counter.get("count") : 0;

  const database = getDatabase();
  const counters = database.collection("aiUsage");
  const own = counters.doc(uid);
  const shared = counters.doc("everyone");

  return database.runTransaction(async (transaction) => {
    const [ownCount, sharedCount] = (await transaction.getAll(own, shared)).map(
      getCount,
    );
    if (ownCount >= maxRequestsPerDay) return "dailyLimit";
    if (sharedCount >= maxForEveryone) return "sharedLimit";

    transaction.set(own, { day, count: ownCount + 1 });
    transaction.set(shared, { day, count: sharedCount + 1 });
    return undefined;
  });
}
