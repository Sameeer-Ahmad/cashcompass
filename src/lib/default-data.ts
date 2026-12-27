import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { cardBillCategoryId, type CategoryType } from "@/lib/categories";
import { db } from "@/lib/firestore";

export const defaultCategories: Record<
  CategoryType,
  [id: string, name: string, icon: string][]
> = {
  bills: [
    ["rent", "Rent", "house"],
    ["electricity", "Electricity", "electricity"],
    ["water", "Water", "water"],
    ["mobile", "Mobile recharge", "phone"],
    ["internet", "Internet", "wifi"],
    [cardBillCategoryId, "Credit card bill", "card"],
    ["loan", "Loan / EMI", "bank"],
    ["insurance", "Insurance", "shield"],
    ["gas", "Cooking gas", "flame"],
    ["home-help", "Home help", "help"],
  ],
  needs: [
    ["groceries", "Groceries", "basket"],
    ["food", "Daily food", "meal"],
    ["transport", "Transport", "car"],
    ["health", "Health", "medicine"],
    ["personal-care", "Personal care", "scissors"],
    ["household", "Household items", "cleaning"],
    ["family", "Family", "family"],
  ],
  wants: [
    ["eating-out", "Eating out", "restaurant"],
    ["shopping", "Shopping", "shopping"],
    ["entertainment", "Entertainment", "movie"],
    ["subscriptions", "Subscriptions", "tv"],
    ["fitness", "Fitness", "fitness"],
    ["travel", "Travel", "plane"],
    ["gifts", "Gifts and parties", "gift"],
    ["other", "Other", "package"],
  ],
  savings: [
    ["investments", "SIP / Investments", "growth"],
    ["emergency-fund", "Emergency fund", "shield"],
    ["other-savings", "Other savings", "piggy-bank"],
  ],
};

const defaultPaymentMethods = [
  ["upi", "UPI"],
  ["cash", "Cash"],
  ["debit-card", "Debit card"],
  ["credit-card", "Credit card"],
  ["net-banking", "Net banking"],
  ["wallet", "Wallet"],
];

export async function addDefaultData(uid: string) {
  const categories = Object.entries(defaultCategories).flatMap(([type, list]) =>
    list.map(([id, name, icon]) => ({ id, name, icon, type })),
  );

  await runTransaction(db, async (transaction) => {
    // The account may have just been deleted on another device.
    const profile = await transaction.get(doc(db, "users", uid));
    // This category can't be deleted, so it shows whether the defaults were added.
    const added = await transaction.get(
      doc(db, "users", uid, "categories", cardBillCategoryId),
    );
    if (!profile.exists() || added.exists()) return;

    const times = {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    categories.forEach(({ id, ...category }, order) =>
      transaction.set(doc(db, "users", uid, "categories", id), {
        ...category,
        order,
        isArchived: false,
        monthlyLimitInPaise: null,
        ...times,
      }),
    );
    defaultPaymentMethods.forEach(([id, name], order) =>
      transaction.set(doc(db, "users", uid, "paymentMethods", id), {
        name,
        order,
        ...times,
      }),
    );
  });
}
