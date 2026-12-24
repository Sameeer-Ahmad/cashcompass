import { FirebaseError } from "firebase/app";

export const minPasswordLength = 10;

export type AuthErrors = { email?: string; password?: string; form?: string };

export function getAuthErrors(error: unknown): AuthErrors {
  switch (error instanceof FirebaseError && error.code) {
    case "auth/invalid-credential":
      return {
        form: "That email and password don't match. Please try again.",
      };
    case "auth/email-already-in-use":
      return {
        email: "An account with this email already exists. Please log in.",
      };
    case "auth/invalid-email":
      return { email: "Enter a valid email address." };
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return { password: `Use at least ${minPasswordLength} characters.` };
    case "auth/user-disabled":
      return { form: "This account has been disabled." };
    case "auth/too-many-requests":
      return { form: "Too many attempts. Please wait a few minutes." };
    case "auth/popup-blocked":
      return {
        form: "Your browser blocked the Google window. Allow pop-ups for this site, then try again.",
      };
    case "auth/account-exists-with-different-credential":
      return {
        form: "You already have an account with this email. Log in with your password.",
      };
    case "auth/network-request-failed":
      return { form: "Can't connect. Check your internet and try again." };
    default:
      return { form: "Something went wrong. Please try again." };
  }
}
