import { initializeApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  updateCurrentUser,
  type User,
} from "firebase/auth";
import { app, auth, createAuth } from "@/lib/firebase";

// New users start on this separate instance, for two reasons:
// - Safari and phones block Google's popup unless its script is ready before the
//   click, and this keeps the script off every other page.
// - The app redirects as soon as it knows the user, so signup can finish first.
export const signInApp = initializeApp(app.options, "sign-in");
export const signInAuth = createAuth(signInApp, {
  popupRedirectResolver: browserPopupRedirectResolver,
});

export async function createAccount(email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(
    signInAuth,
    email,
    password,
  );
  return user;
}

export async function enterApp(user: User) {
  await updateCurrentUser(auth, user);
  await signOut(signInAuth);
}

export async function signInWithGoogle() {
  const { user } = await signInWithPopup(signInAuth, new GoogleAuthProvider());
  await enterApp(user);
}
