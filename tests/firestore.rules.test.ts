import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

let testEnv: RulesTestEnvironment;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-cashcompass",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

after(() => testEnv.cleanup());

type AccessOptions = {
  of?: string | null;
  emailVerified?: boolean;
  minutesSinceLogin?: number;
};

function profileAs(
  uid: string | null,
  { of = uid, emailVerified = true, minutesSinceLogin = 0 }: AccessOptions = {},
) {
  const context = uid
    ? testEnv.authenticatedContext(uid, {
        email_verified: emailVerified,
        auth_time: Math.floor(Date.now() / 1000) - minutesSinceLogin * 60,
      })
    : testEnv.unauthenticatedContext();
  return doc(context.firestore(), `users/${of}`);
}

function validProfile() {
  return {
    name: "Asha",
    monthlyIncomeInPaise: 5_000_000 as unknown,
    createdAt: serverTimestamp() as unknown,
    updatedAt: serverTimestamp() as unknown,
  };
}

async function createProfile() {
  const uid = randomUUID();
  await assertSucceeds(setDoc(profileAs(uid), validProfile()));
  return uid;
}

test("verified users can create, read and update their own profile", async () => {
  const uid = await createProfile();
  await assertSucceeds(getDoc(profileAs(uid)));
  await assertSucceeds(
    updateDoc(profileAs(uid), {
      name: "Asha Rao",
      monthlyIncomeInPaise: null,
      updatedAt: serverTimestamp(),
    }),
  );
});

test("verified users can check whether their profile exists", async () => {
  await assertSucceeds(getDoc(profileAs(randomUUID())));
});

test("nobody can read or change someone else's profile", async () => {
  const uid = await createProfile();
  const asOther = profileAs(randomUUID(), { of: uid });
  await assertFails(getDoc(asOther));
  await assertFails(setDoc(asOther, validProfile()));
  await assertFails(
    updateDoc(asOther, { name: "Ravi", updatedAt: serverTimestamp() }),
  );
  await assertFails(deleteDoc(asOther));
  await assertFails(
    setDoc(profileAs(randomUUID(), { of: randomUUID() }), validProfile()),
  );
});

test("signed-out visitors can't read or change profiles", async () => {
  const uid = await createProfile();
  const signedOut = profileAs(null, { of: uid });
  await assertFails(getDoc(signedOut));
  await assertFails(
    updateDoc(signedOut, { name: "Ravi", updatedAt: serverTimestamp() }),
  );
  await assertFails(
    setDoc(profileAs(null, { of: randomUUID() }), validProfile()),
  );
});

test("unverified users can't read or change their own profile", async () => {
  const uid = await createProfile();
  const unverified = profileAs(uid, { emailVerified: false });
  await assertFails(getDoc(unverified));
  await assertFails(
    updateDoc(unverified, { name: "Asha Rao", updatedAt: serverTimestamp() }),
  );
  await assertFails(
    setDoc(profileAs(randomUUID(), { emailVerified: false }), validProfile()),
  );
});

test("profiles can't be listed or replaced", async () => {
  const uid = await createProfile();
  const profile = profileAs(uid);
  await assertFails(getDocs(collection(profile.firestore, "users")));
  await assertFails(setDoc(profile, validProfile()));
});

test("profiles and payment methods are only deleted soon after a login", async () => {
  const uid = await createProfile();
  await assertSucceeds(
    setDoc(itemAs(uid, "paymentMethods"), validItems.paymentMethods),
  );

  const late = { minutesSinceLogin: 11 };
  await assertFails(deleteDoc(profileAs(uid, late)));
  await assertFails(deleteDoc(itemAs(uid, "paymentMethods", late)));
  await assertFails(deleteDoc(profileAs(uid, { emailVerified: false })));

  const recent = { minutesSinceLogin: 9 };
  await assertSucceeds(deleteDoc(itemAs(uid, "paymentMethods", recent)));
  await assertSucceeds(deleteDoc(profileAs(uid, recent)));
});

const plan = {
  unit: "percent",
  needs: 52.5,
  wants: 25,
  investments: 10,
  emergency: 5,
  other: 5,
};

test("profiles can have settings and a plan", async () => {
  const profile = profileAs(await createProfile());
  for (const settings of [
    { payday: "end", weekStart: "sunday", cardMode: "bill", plan },
    { payday: "start", weekStart: "monday", cardMode: "purchases", plan: null },
    { plan: { ...plan, unit: "rupees", needs: 5_000_000 } },
  ])
    await assertSucceeds(
      updateDoc(profile, { ...settings, updatedAt: serverTimestamp() }),
    );
});

const longAgo = Timestamp.fromMillis(0);
const invalidFields = {
  "an empty name": { name: "" },
  "a blank name": { name: "   " },
  "a name that is too long": { name: "a".repeat(101) },
  "a name that isn't text": { name: 42 },
  "a missing name": { name: deleteField() },
  "income with a fraction of a paisa": { monthlyIncomeInPaise: 100.5 },
  "income as text": { monthlyIncomeInPaise: "50000" },
  "negative income": { monthlyIncomeInPaise: -1 },
  "income above the limit": { monthlyIncomeInPaise: 100_000_000_001 },
  "missing income": { monthlyIncomeInPaise: deleteField() },
  "a made-up creation time": { createdAt: longAgo },
  "a made-up update time": { updatedAt: longAgo },
  "an unknown field": { email: "asha@example.com" },
  "an unknown payday": { payday: "friday" },
  "an unknown week start": { weekStart: "friday" },
  "an unknown card mode": { cardMode: "both" },
  "a plan as text": { plan: "50/30/20" },
  "a plan with an unknown unit": { plan: { ...plan, unit: "dollars" } },
  "a target above 100%": { plan: { ...plan, needs: 101 } },
  "a negative target": { plan: { ...plan, wants: -1 } },
  "a plan with a missing target": { plan: { unit: "percent", needs: 50 } },
  "a plan with an unknown field": { plan: { ...plan, fun: 5 } },
};

for (const [name, fields] of Object.entries(invalidFields)) {
  test(`profiles can't have ${name}`, async () => {
    const newProfile = profileAs(randomUUID());
    await assertFails(
      setDoc(newProfile, { ...validProfile(), ...fields }, { merge: true }),
    );

    const existingProfile = profileAs(await createProfile());
    await assertFails(
      updateDoc(existingProfile, { updatedAt: serverTimestamp(), ...fields }),
    );
  });
}

test("profiles can have the smallest and largest values", async () => {
  for (const fields of [
    { name: "A", monthlyIncomeInPaise: 0 },
    { name: "a".repeat(100), monthlyIncomeInPaise: 100_000_000_000 },
    { name: "आशा", monthlyIncomeInPaise: null },
  ])
    await assertSucceeds(
      setDoc(profileAs(randomUUID()), { ...validProfile(), ...fields }),
    );
});

test("every other path is denied, even for verified users", async () => {
  const uid = await createProfile();
  const { firestore: db } = profileAs(uid);
  for (const path of ["anything/else", `users/${uid}/anything/else`]) {
    await assertFails(getDoc(doc(db, path)));
    await assertFails(setDoc(doc(db, path), { name: "Asha" }));
  }
});

const times = { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };

const expense = {
  type: "expense",
  amountInPaise: 15_050,
  date: "2026-12-25",
  month: "2026-12",
  note: "Lunch",
  categoryId: "food",
  paymentMethodId: "upi",
  goalId: null,
  ...times,
};

const income = {
  type: "income",
  amountInPaise: 5_000_000,
  date: "2026-12-01",
  month: "2026-12",
  note: "",
  source: "salary",
  ...times,
};

const validItems = {
  transactions: expense,
  categories: {
    name: "Food",
    type: "needs",
    icon: "meal",
    order: 0,
    isArchived: false,
    monthlyLimitInPaise: null,
    ...times,
  },
  paymentMethods: { name: "UPI", order: 0, ...times },
  budgets: {
    month: "2026-12",
    categoryId: "food",
    amountInPaise: 500_000,
    updatedAt: serverTimestamp(),
  },
  goals: {
    name: "New laptop",
    targetInPaise: 6_000_000,
    startingAmountInPaise: 0,
    startMonth: "2026-12",
    endMonth: "2027-05",
    categoryId: "other-savings",
    ...times,
  },
  bills: {
    name: "Rent",
    categoryId: "rent",
    amountInPaise: 1_500_000,
    billDay: null,
    dueDay: 5,
    isActive: true,
    addedOn: "2026-12-25",
    ...times,
  },
  accounts: {
    name: "Salary account",
    type: "bank",
    openingBalanceInPaise: 2_500_000,
    openingDate: "2026-12-01",
    color: "blue",
    description: "",
    archivedOn: null,
    ...times,
  },
  scheduledTransactions: {
    type: "expense",
    name: "Music",
    amountInPaise: 11_900,
    frequency: "monthly",
    startDate: "2026-12-31",
    endDate: null,
    activeFrom: "2026-12-31",
    isActive: true,
    note: "",
    categoryId: "subscriptions",
    paymentMethodId: "upi",
    goalId: null,
    accountId: null,
    toAccountId: null,
    ...times,
  },
};

function itemAs(
  uid: string | null,
  collectionName: string,
  options?: AccessOptions,
) {
  const profile = profileAs(uid, options);
  // The id of a limit says which month and category it's for.
  const id = collectionName === "budgets" ? "2026-12_food" : "one";
  return doc(profile, collectionName, id);
}

for (const [name, item] of Object.entries(validItems)) {
  test(`verified users can add, list and change their own ${name}`, async () => {
    const own = itemAs(randomUUID(), name);
    await assertSucceeds(setDoc(own, item));
    await assertSucceeds(getDocs(own.parent));
    await assertSucceeds(updateDoc(own, { updatedAt: serverTimestamp() }));
  });

  test(`nobody else can read or change ${name}`, async () => {
    const uid = randomUUID();
    await assertSucceeds(setDoc(itemAs(uid, name), item));

    for (const stranger of [
      itemAs(randomUUID(), name, { of: uid }),
      itemAs(null, name, { of: uid }),
      itemAs(uid, name, { emailVerified: false }),
    ]) {
      await assertFails(getDoc(stranger));
      await assertFails(getDocs(stranger.parent));
      await assertFails(setDoc(stranger, item));
      await assertFails(updateDoc(stranger, { updatedAt: serverTimestamp() }));
      await assertFails(deleteDoc(stranger));
      await assertFails(setDoc(doc(stranger.parent, "two"), item));
    }
  });
}

test("everything except payment methods can be deleted at any time", async () => {
  const uid = randomUUID();
  const { paymentMethods: _, ...deletable } = validItems;
  for (const [name, item] of Object.entries(deletable)) {
    await assertSucceeds(setDoc(itemAs(uid, name), item));
    await assertSucceeds(
      deleteDoc(itemAs(uid, name, { minutesSinceLogin: 600 })),
    );
  }
});

function deletedAccountAs(uid: string | null, options?: AccessOptions) {
  const profile = profileAs(uid, options);
  return doc(profile.firestore, "deletedAccounts", profile.id);
}

const deletion = { deletedAt: serverTimestamp() };

async function deleteAccount(uid: string) {
  const profile = profileAs(uid);
  const batch = writeBatch(profile.firestore);
  batch.set(doc(profile.firestore, "deletedAccounts", uid), deletion);
  batch.delete(profile);
  await assertSucceeds(batch.commit());
}

test("old logins can't bring back a deleted account", async () => {
  const uid = await createProfile();
  for (const [name, item] of Object.entries(validItems))
    await assertSucceeds(setDoc(itemAs(uid, name), item));
  await deleteAccount(uid);

  for (const login of [{ minutesSinceLogin: 30 }, { minutesSinceLogin: 0 }]) {
    await assertFails(setDoc(profileAs(uid, login), validProfile()));
    for (const [name, item] of Object.entries(validItems)) {
      const old = itemAs(uid, name, login);
      await assertFails(updateDoc(old, { updatedAt: serverTimestamp() }));
      if (name !== "budgets")
        await assertFails(setDoc(doc(old.parent, "two"), item));
    }
  }

  for (const name of Object.keys(validItems)) {
    await assertSucceeds(deleteDoc(itemAs(uid, name)));
    await assertFails(
      setDoc(itemAs(uid, name), validItems[name as keyof typeof validItems]),
    );
  }
});

test("a deleted account stays deleted", async () => {
  const uid = await createProfile();
  await deleteAccount(uid);
  await assertSucceeds(getDoc(deletedAccountAs(uid)));
  await assertFails(deleteDoc(deletedAccountAs(uid)));
  await assertFails(
    updateDoc(deletedAccountAs(uid), { deletedAt: deleteField() }),
  );
  // Trying again after a failed deletion marks it once more.
  await deleteAccount(uid);
});

test("only the owner can mark an account as deleted, soon after a login", async () => {
  const uid = await createProfile();
  for (const mark of [
    deletedAccountAs(randomUUID(), { of: uid }),
    deletedAccountAs(null, { of: uid }),
    deletedAccountAs(uid, { emailVerified: false }),
    deletedAccountAs(uid, { minutesSinceLogin: 11 }),
  ])
    await assertFails(setDoc(mark, deletion));

  const own = deletedAccountAs(uid);
  await assertFails(setDoc(own, { deletedAt: longAgo }));
  await assertFails(setDoc(own, { ...deletion, name: "Asha" }));
  await assertFails(getDoc(deletedAccountAs(randomUUID(), { of: uid })));
  await assertFails(getDocs(own.parent));
  await assertSucceeds(
    updateDoc(profileAs(uid), { updatedAt: serverTimestamp() }),
  );
});

test("large imports can be saved in one go", async () => {
  const uid = randomUUID();
  await addAccounts(uid, ["bank"]);
  const transactions = itemAs(uid, "transactions").parent;
  const batch = writeBatch(transactions.firestore);
  for (let index = 0; index < 400; index++)
    batch.set(doc(transactions, `row-${index}`), {
      ...expense,
      accountId: "bank",
    });
  await assertSucceeds(batch.commit());
});

const invalidItems = {
  transactions: {
    "no amount": { amountInPaise: 0 },
    "a negative amount": { amountInPaise: -100 },
    "a fraction of a paisa": { amountInPaise: 100.5 },
    "an amount as text": { amountInPaise: "100" },
    "an amount above the limit": { amountInPaise: 100_000_000_001 },
    "a date that doesn't exist": { date: "2026-02-31", month: "2026-02" },
    "a date that moves to the next month": {
      date: "2026-02-31",
      month: "2026-03",
    },
    "a date in another format": { date: "25-12-2026" },
    "the wrong month": { month: "2026-11" },
    "an expense in the next month": { month: "2027-01" },
    "a long note": { note: "a".repeat(201) },
    "an unknown type": { type: "transfer" },
    "no category": { categoryId: "" },
    "a missing payment method": { paymentMethodId: deleteField() },
    "a source on an expense": { source: "salary" },
    "an empty goal": { goalId: "" },
    "a missing goal": { goalId: deleteField() },
  },
  categories: {
    "a blank name": { name: " " },
    "a long name": { name: "a".repeat(61) },
    "an unknown type": { type: "fun" },
    "no icon": { icon: "" },
    "an order as text": { order: "1" },
    "archived as text": { isArchived: "no" },
    "a limit of zero": { monthlyLimitInPaise: 0 },
    "a limit with a fraction of a paisa": { monthlyLimitInPaise: 100.5 },
    "a limit on savings": { type: "savings", monthlyLimitInPaise: 100 },
  },
  paymentMethods: {
    "a blank name": { name: " " },
    "a long name": { name: "a".repeat(41) },
    "an order as text": { order: "1" },
  },
  budgets: {
    "another month than its id": { month: "2026-11" },
    "another category than its id": { categoryId: "rent" },
    "a limit of zero": { amountInPaise: 0 },
    "a limit as text": { amountInPaise: "500" },
  },
  goals: {
    "a blank name": { name: " " },
    "no target": { targetInPaise: 0 },
    "a full start": { startingAmountInPaise: 6_000_000 },
    "a negative start": { startingAmountInPaise: -1 },
    "a month that doesn't exist": { endMonth: "2027-13" },
    "an end before its start": { endMonth: "2026-11" },
    "no category": { categoryId: "" },
  },
  bills: {
    "a blank name": { name: " " },
    "no amount": { amountInPaise: 0 },
    "no due day": { dueDay: null },
    "a due day after the 31st": { dueDay: 32 },
    "a bill day before the 1st": { billDay: 0 },
    "active as text": { isActive: "yes" },
    "a start in another format": { addedOn: "25-12-2026" },
  },
  accounts: {
    "a blank name": { name: " " },
    "an unknown type": { type: "loan" },
    "no opening balance": { openingBalanceInPaise: null },
    "an opening balance with a fraction": { openingBalanceInPaise: 10.5 },
    "an opening balance above the limit": {
      openingBalanceInPaise: 100_000_000_001,
    },
    "an opening date that doesn't exist": { openingDate: "2026-02-31" },
    "an unknown colour": { color: "black" },
    "a long description": { description: "a".repeat(201) },
    "archived as true": { archivedOn: true },
  },
  scheduledTransactions: {
    "a blank name": { name: "" },
    "no amount": { amountInPaise: 0 },
    "an unknown frequency": { frequency: "hourly" },
    "a start that doesn't exist": { startDate: "2026-02-31" },
    "an end before the start": { endDate: "2026-12-30" },
    "an end that doesn't exist": { endDate: "2027-02-30" },
    "no active date": { activeFrom: null },
    "paused as text": { isActive: "no" },
    "an account that isn't theirs": { accountId: "missing" },
    "an income source": { source: "salary" },
  },
};

for (const [name, cases] of Object.entries(invalidItems)) {
  const invalidCases = {
    ...cases,
    // Limits don't have a creation time, so there it's an unknown field.
    "a made-up creation time": { createdAt: longAgo },
    "a made-up update time": { updatedAt: longAgo },
    "an unknown field": { isAdmin: true },
  };
  for (const [problem, fields] of Object.entries(invalidCases))
    test(`${name} can't have ${problem}`, async () => {
      const item = validItems[name as keyof typeof validItems];
      const added = itemAs(randomUUID(), name);
      await assertFails(setDoc(added, { ...item, ...fields }, { merge: true }));

      const existing = itemAs(randomUUID(), name);
      await assertSucceeds(setDoc(existing, item));
      await assertFails(
        updateDoc(existing, { updatedAt: serverTimestamp(), ...fields }),
      );
    });
}

test("limits, goals and bills can have their other valid values", async () => {
  const add = (name: keyof typeof validItems, fields: object) =>
    setDoc(itemAs(randomUUID(), name), { ...validItems[name], ...fields });

  await assertSucceeds(add("transactions", { goalId: "one" }));
  await assertSucceeds(add("categories", { monthlyLimitInPaise: 100 }));
  await assertSucceeds(add("budgets", { amountInPaise: null }));
  await assertSucceeds(add("goals", { startingAmountInPaise: 5_999_999 }));
  await assertSucceeds(add("goals", { endMonth: "2026-12" }));
  await assertSucceeds(add("bills", { billDay: 31, dueDay: 1 }));
  await assertSucceeds(add("bills", { isActive: false }));
});

async function addAccounts(uid: string, names: string[], fields = {}) {
  const accounts = itemAs(uid, "accounts").parent;
  for (const name of names)
    await assertSucceeds(
      setDoc(doc(accounts, name), { ...validItems.accounts, ...fields }),
    );
}

test("a card stays a card, and can start with money owed", async () => {
  const uid = randomUUID();
  await addAccounts(uid, ["bank"]);
  await addAccounts(uid, ["card"], {
    type: "card",
    openingBalanceInPaise: -500_000,
  });
  const accounts = itemAs(uid, "accounts").parent;
  const change = (id: string, fields: object) =>
    updateDoc(doc(accounts, id), { ...fields, updatedAt: serverTimestamp() });

  await assertSucceeds(change("bank", { type: "wallet" }));
  await assertSucceeds(change("card", { archivedOn: "2026-12-25" }));
  await assertFails(change("bank", { type: "card" }));
  await assertFails(change("card", { type: "cash" }));
});

test("transactions can only use the owner's own accounts", async () => {
  const uid = randomUUID();
  const own = itemAs(uid, "transactions");
  await addAccounts(uid, ["bank", "savings"]);
  await addAccounts(randomUUID(), ["theirs"]);

  await assertSucceeds(setDoc(own, { ...expense, accountId: "bank" }));
  await assertSucceeds(
    updateDoc(own, { toAccountId: "savings", updatedAt: serverTimestamp() }),
  );
  await assertSucceeds(
    setDoc(doc(own.parent, "salary"), { ...income, accountId: "bank" }),
  );
  await assertSucceeds(
    setDoc(doc(own.parent, "none"), {
      ...expense,
      accountId: null,
      toAccountId: null,
    }),
  );

  for (const fields of [
    { accountId: "theirs" },
    { accountId: "" },
    { accountId: 1 },
    { toAccountId: "missing" },
    { accountId: "bank", toAccountId: "bank" },
  ])
    await assertFails(
      setDoc(doc(own.parent, "two"), { ...expense, ...fields }),
    );
  await assertFails(
    setDoc(doc(own.parent, "two"), { ...income, toAccountId: "bank" }),
  );
});

const transfer = {
  type: "transfer",
  amountInPaise: 100_000,
  date: "2026-12-05",
  month: "2026-12",
  note: "",
  accountId: "bank",
  toAccountId: "wallet",
  ...times,
};

test("a transfer needs two different open accounts", async () => {
  const uid = randomUUID();
  const own = itemAs(uid, "transactions");
  await addAccounts(uid, ["bank", "wallet", "cash"]);
  await addAccounts(uid, ["old"], { archivedOn: "2026-12-01" });

  await assertSucceeds(setDoc(own, transfer));
  for (const fields of [
    { toAccountId: "bank" },
    { toAccountId: null },
    { accountId: null },
    { toAccountId: "missing" },
    { toAccountId: "old" },
    { accountId: "old" },
    { amountInPaise: 0 },
    { month: "2027-01" },
    { categoryId: "groceries" },
  ])
    await assertFails(
      setDoc(doc(own.parent, "two"), { ...transfer, ...fields }),
    );

  const change = (fields: object) =>
    updateDoc(own, { ...fields, updatedAt: serverTimestamp() });
  await assertSucceeds(change({ toAccountId: "cash", amountInPaise: 5000 }));
  await assertFails(change({ toAccountId: "old" }));
  await assertFails(change({ toAccountId: "bank" }));

  // One that is already there stays usable when an account is archived.
  await assertSucceeds(
    updateDoc(doc(profileAs(uid), "accounts", "cash"), {
      archivedOn: "2026-12-20",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(change({ note: "For the trip" }));
  await assertSucceeds(deleteDoc(own));
});

test("a transaction keeps its type", async () => {
  const uid = randomUUID();
  const own = itemAs(uid, "transactions");
  await addAccounts(uid, ["bank", "wallet"]);
  await assertSucceeds(setDoc(own, expense));
  const { createdAt } = (await getDoc(own)).data()!;
  await assertFails(setDoc(own, { ...income, createdAt }));
  await assertFails(setDoc(own, { ...transfer, createdAt }));
});

test("older transactions can still change, and get an account", async () => {
  const uid = randomUUID();
  const old = itemAs(uid, "transactions");
  await addAccounts(uid, ["bank"]);
  await assertSucceeds(setDoc(old, expense));
  for (const fields of [
    { note: "Dinner" },
    { accountId: "bank" },
    { accountId: null },
  ])
    await assertSucceeds(
      updateDoc(old, { ...fields, updatedAt: serverTimestamp() }),
    );

  // One whose account is gone isn't stuck.
  await assertSucceeds(
    updateDoc(old, { accountId: "bank", updatedAt: serverTimestamp() }),
  );
  await assertSucceeds(deleteDoc(doc(profileAs(uid), "accounts", "bank")));
  await assertSucceeds(
    updateDoc(old, { note: "Lunch", updatedAt: serverTimestamp() }),
  );
});

const refund = {
  type: "refund",
  refundOf: "expense",
  categoryId: expense.categoryId,
  amountInPaise: 1_000,
  date: "2026-12-20",
  month: "2026-12",
  note: "",
  accountId: null,
  ...times,
};

async function addExpense(uid: string) {
  await assertSucceeds(
    setDoc(doc(profileAs(uid), "transactions", "expense"), {
      ...expense,
      amountInPaise: 3_000,
    }),
  );
}

// Changes a refund and its expense's total together, as the app does.
function changeRefund(
  uid: string,
  id: string,
  item: object | null,
  change: number,
  expenseChanges: object = {},
) {
  const { parent } = itemAs(uid, "transactions");
  const batch = writeBatch(parent.firestore);
  if (item === null) batch.delete(doc(parent, id));
  else if ("createdAt" in item) batch.set(doc(parent, id), item);
  else batch.update(doc(parent, id), { ...item, updatedAt: serverTimestamp() });
  batch.update(doc(parent, "expense"), {
    refundedInPaise: increment(change),
    lastRefundId: id,
    updatedAt: serverTimestamp(),
    ...expenseChanges,
  });
  return batch.commit();
}

test("an expense can be refunded in parts, up to its amount", async () => {
  const uid = randomUUID();
  await addExpense(uid);
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));
  await assertFails(
    changeRefund(uid, "two", { ...refund, amountInPaise: 2_001 }, 2_001),
  );
  await assertSucceeds(
    changeRefund(uid, "two", { ...refund, amountInPaise: 2_000 }, 2_000),
  );
  await assertFails(changeRefund(uid, "three", refund, 1_000));

  const own = doc(profileAs(uid), "transactions", "expense");
  assert.equal((await getDoc(own)).data()!.refundedInPaise, 3_000);
  await assertFails(
    updateDoc(own, { amountInPaise: 2_999, updatedAt: serverTimestamp() }),
  );
});

test("a refund and its expense's total only change together", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  const change = (id: string, fields: object) =>
    updateDoc(doc(parent, id), { ...fields, updatedAt: serverTimestamp() });
  await addExpense(uid);

  await assertFails(setDoc(doc(parent, "one"), refund));
  await assertFails(changeRefund(uid, "one", refund, 999));
  await assertFails(changeRefund(uid, "one", refund, 0));
  await assertFails(
    changeRefund(uid, "one", refund, 1_000, { lastRefundId: "two" }),
  );
  await assertFails(
    change("expense", { refundedInPaise: 1_000, lastRefundId: "one" }),
  );
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));

  await assertFails(change("one", { amountInPaise: 500 }));
  await assertFails(changeRefund(uid, "one", { amountInPaise: 500 }, 0));
  await assertFails(change("expense", { refundedInPaise: 0 }));
  await assertSucceeds(changeRefund(uid, "one", { amountInPaise: 500 }, -500));
  await assertSucceeds(change("one", { note: "Shoes", date: "2026-12-21" }));
  await assertFails(change("one", { refundOf: "other" }));
  await assertSucceeds(change("expense", { note: "Shoes" }));
});

test("a refund can't be deleted twice, or left without its expense", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  await addExpense(uid);
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));
  await assertSucceeds(changeRefund(uid, "two", refund, 1_000));

  await assertFails(deleteDoc(doc(parent, "one")));
  await assertFails(deleteDoc(doc(parent, "expense")));
  await assertSucceeds(changeRefund(uid, "one", null, -1_000));
  await assertFails(changeRefund(uid, "one", null, -1_000));
  await assertFails(deleteDoc(doc(parent, "expense")));
  await assertSucceeds(changeRefund(uid, "two", null, -1_000));
  await assertSucceeds(deleteDoc(doc(parent, "expense")));
});

test("a refund keeps the category of its expense", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  await addExpense(uid);
  await assertFails(
    changeRefund(uid, "one", { ...refund, categoryId: "rent" }, 1_000),
  );
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));
  const moved = { categoryId: "rent", updatedAt: serverTimestamp() };
  await assertFails(updateDoc(doc(parent, "one"), moved));

  const batch = writeBatch(parent.firestore);
  batch.update(doc(parent, "one"), moved);
  batch.update(doc(parent, "expense"), { ...moved, refundedInPaise: 1_000 });
  await assertSucceeds(batch.commit());
});

test("only expenses can be refunded", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  await assertFails(changeRefund(uid, "one", refund, 1_000));
  await assertSucceeds(setDoc(doc(parent, "expense"), income));
  await assertFails(changeRefund(uid, "one", refund, 1_000));
});

for (const [problem, fields] of Object.entries({
  "no amount": { amountInPaise: 0 },
  "an unknown account": { accountId: "someone-elses" },
  "another month than its date": { month: "2027-01" },
  "a note that's too long": { note: "a".repeat(201) },
  "an unknown field": { paymentMethodId: "upi" },
}))
  test(`refunds can't have ${problem}`, async () => {
    const uid = randomUUID();
    await addExpense(uid);
    const item = { ...refund, ...fields };
    await assertFails(changeRefund(uid, "one", item, item.amountInPaise));
  });

test("an expense's total only counts its own refunds", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  const counted = { refundedInPaise: 1_000, updatedAt: serverTimestamp() };
  const countAs = (id: string, item: object) => {
    const batch = writeBatch(parent.firestore);
    batch.set(doc(parent, id), { ...item, amountInPaise: 1_000 });
    batch.update(doc(parent, "expense"), { ...counted, lastRefundId: id });
    return batch.commit();
  };
  await addExpense(uid);
  await assertFails(countAs("salary", income));
  await assertFails(countAs("lunch", expense));
  await assertFails(
    setDoc(doc(parent, "self"), {
      ...expense,
      amountInPaise: 1_000,
      refundedInPaise: 1_000,
      lastRefundId: "self",
    }),
  );
  await assertFails(
    updateDoc(doc(parent, "expense"), {
      lastRefundId: { anything: true },
      updatedAt: serverTimestamp(),
    }),
  );

  // A refund of one expense doesn't count for another one too.
  await assertSucceeds(setDoc(doc(parent, "other"), expense));
  const batch = writeBatch(parent.firestore);
  batch.set(doc(parent, "one"), refund);
  for (const id of ["expense", "other"])
    batch.update(doc(parent, id), { ...counted, lastRefundId: "one" });
  await assertFails(batch.commit());
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));
});

test("refunds saved at the same moment stay within the expense", async () => {
  const uid = randomUUID();
  const { parent } = itemAs(uid, "transactions");
  const getTotal = async () =>
    (await getDoc(doc(parent, "expense"))).data()!.refundedInPaise;
  const countSaved = async (changes: Promise<void>[]) =>
    (await Promise.allSettled(changes)).filter(
      ({ status }) => status === "fulfilled",
    ).length;
  const ids = ["one", "two", "three", "four", "five"];
  await addExpense(uid);

  // Each has its own connection, like tabs and devices do.
  const saved = await countSaved(
    ids.map((id) => changeRefund(uid, id, refund, 1_000)),
  );
  assert.equal(saved, 3);
  assert.equal(await getTotal(), 3_000);

  const refunds = await getDocs(parent);
  const { id } = refunds.docs.find((item) => item.data().type === "refund")!;
  const deleted = await countSaved(
    ids.map(() => changeRefund(uid, id, null, -1_000)),
  );
  assert.equal(deleted, 1);
  assert.equal(await getTotal(), 2_000);
});

test("refunds are deleted together with the whole account", async () => {
  const uid = await createProfile();
  const { parent } = itemAs(uid, "transactions");
  await addExpense(uid);
  await assertSucceeds(changeRefund(uid, "one", refund, 1_000));
  await deleteAccount(uid);
  const batch = writeBatch(parent.firestore);
  for (const id of ["one", "expense"]) batch.delete(doc(parent, id));
  await assertSucceeds(batch.commit());
});

// Each of these is one paid bill or one confirmed date, so it's never replaced.
const claims = {
  billPayments: {
    id: "rent_2026-12",
    item: {
      billId: "rent",
      billMonth: "2026-12",
      transactionId: "one",
      ...times,
    },
    invalid: {
      "another bill than its id": { billId: "internet" },
      "another month than its id": { billMonth: "2027-01" },
      "no transaction": { transactionId: "" },
      "an unknown field": { amountInPaise: 100 },
      "a made-up creation time": { createdAt: longAgo },
    },
  },
  occurrences: {
    id: "salary_2026-12-01",
    item: {
      scheduleId: "salary",
      date: "2026-12-01",
      status: "done",
      transactionId: "one",
      ...times,
    },
    invalid: {
      "another schedule than its id": { scheduleId: "rent" },
      "another date than its id": { date: "2026-12-02" },
      "an unknown status": { status: "paid" },
      "no transaction": { transactionId: null },
      "a transaction when it's skipped": { status: "skipped" },
      "an unknown field": { amountInPaise: 100 },
      "a made-up creation time": { createdAt: longAgo },
    },
  },
};

for (const [name, { id, item, invalid }] of Object.entries(claims)) {
  const claimAs = (uid: string | null, options?: AccessOptions) =>
    doc(profileAs(uid, options), name, id);

  test(`${name} can only be added once`, async () => {
    const uid = randomUUID();
    const claim = claimAs(uid);
    await assertSucceeds(setDoc(claim, item));
    await assertSucceeds(getDocs(claim.parent));

    const second = { ...item, transactionId: "two" };
    await assertFails(setDoc(claim, second));
    await assertFails(updateDoc(claim, { transactionId: "two" }));

    const batch = writeBatch(claim.firestore);
    const transaction = doc(claim.firestore, `users/${uid}/transactions/two`);
    batch.set(transaction, expense);
    batch.set(claim, second);
    await assertFails(batch.commit());
    assert.equal((await getDoc(transaction)).exists(), false);

    await assertSucceeds(deleteDoc(claim));
    await assertSucceeds(setDoc(claim, second));
  });

  test(`nobody else can read or change ${name}`, async () => {
    const uid = randomUUID();
    await assertSucceeds(setDoc(claimAs(uid), item));
    for (const stranger of [
      claimAs(randomUUID(), { of: uid }),
      claimAs(null, { of: uid }),
      claimAs(uid, { emailVerified: false }),
    ]) {
      await assertFails(getDoc(stranger));
      await assertFails(getDocs(stranger.parent));
      await assertFails(deleteDoc(stranger));
    }
    for (const stranger of [
      claimAs(randomUUID(), { of: randomUUID() }),
      claimAs(null, { of: randomUUID() }),
      claimAs(randomUUID(), { emailVerified: false }),
    ])
      await assertFails(setDoc(stranger, item));
  });

  for (const [problem, fields] of Object.entries(invalid))
    test(`${name} can't have ${problem}`, async () => {
      await assertFails(setDoc(claimAs(randomUUID()), { ...item, ...fields }));
    });
}

test("an added date is only taken back with its transaction", async () => {
  const uid = randomUUID();
  const own = profileAs(uid);
  const transaction = doc(own, "transactions", "one");
  const { id, item } = claims.occurrences;
  const claim = doc(own, "occurrences", id);
  const add = (...items: [typeof claim, object][]) => {
    const batch = writeBatch(own.firestore);
    for (const [ref, data] of items) batch.set(ref, data);
    return batch.commit();
  };
  await assertSucceeds(add([transaction, income], [claim, item]));
  await assertFails(deleteDoc(claim));

  const batch = writeBatch(own.firestore);
  batch.delete(transaction);
  batch.delete(claim);
  await assertSucceeds(batch.commit());

  const skipped = { ...item, status: "skipped", transactionId: null };
  await assertSucceeds(setDoc(claim, skipped));
  await assertSucceeds(deleteDoc(claim));
  await assertSucceeds(deleteDoc(claim));
});

test("more added dates than one batch can look up go with the account", async () => {
  const uid = await createProfile();
  const own = profileAs(uid);
  const dates = Array.from(
    { length: 28 },
    (_, day) => `2026-11-${String(day + 1).padStart(2, "0")}`,
  );
  for (const date of dates)
    await assertSucceeds(
      setDoc(doc(own, "occurrences", `salary_${date}`), {
        ...claims.occurrences.item,
        date,
        transactionId: date,
      }),
    );
  await deleteAccount(uid);
  const batch = writeBatch(own.firestore);
  for (const date of dates)
    batch.delete(doc(own, "occurrences", `salary_${date}`));
  await assertSucceeds(batch.commit());
});

test("a skipped date has no transaction", async () => {
  await assertSucceeds(
    setDoc(doc(profileAs(randomUUID()), "occurrences", "rent_2026-12-05"), {
      scheduleId: "rent",
      date: "2026-12-05",
      status: "skipped",
      transactionId: null,
      ...times,
    }),
  );
});

test("only a salary from the 20th can count in the next month", async () => {
  const add = (fields: object) =>
    setDoc(itemAs(randomUUID(), "transactions"), { ...income, ...fields });

  await assertSucceeds(add({}));
  await assertSucceeds(add({ date: "2028-02-29", month: "2028-02" }));
  await assertSucceeds(add({ date: "2026-11-30", month: "2026-12" }));
  await assertSucceeds(add({ date: "2026-12-20", month: "2027-01" }));
  await assertSucceeds(add({ date: "2026-12-31", month: "2027-01" }));
  await assertSucceeds(add({ date: "2027-01-31", month: "2027-02" }));

  await assertFails(add({ date: "2026-12-19", month: "2027-01" }));
  await assertFails(add({ date: "2026-12-31", month: "2027-02" }));
  await assertFails(add({ date: "2026-12-31", month: "2026-11" }));
  await assertFails(
    add({ date: "2026-12-31", month: "2027-01", source: "bonus" }),
  );
  await assertFails(add({ source: "lottery" }));
  await assertFails(add({ categoryId: "food" }));
});
