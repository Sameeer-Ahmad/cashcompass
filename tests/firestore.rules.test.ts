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
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

let testEnv: RulesTestEnvironment;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-cashcompass",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

after(() => testEnv.cleanup());

function profileAs(
  uid: string | null,
  {
    of = uid,
    emailVerified = true,
  }: { of?: string | null; emailVerified?: boolean } = {},
) {
  const context = uid
    ? testEnv.authenticatedContext(uid, { email_verified: emailVerified })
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

test("profiles can't be listed, deleted or replaced", async () => {
  const uid = await createProfile();
  const profile = profileAs(uid);
  await assertFails(getDocs(collection(profile.firestore, "users")));
  await assertFails(deleteDoc(profile));
  await assertFails(setDoc(profile, validProfile()));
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
  for (const path of ["anything/else", `users/${uid}/transactions/one`]) {
    await assertFails(getDoc(doc(db, path)));
    await assertFails(setDoc(doc(db, path), { name: "Asha" }));
  }
});
