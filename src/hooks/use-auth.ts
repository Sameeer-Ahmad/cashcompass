import type { User } from "firebase/auth";
import { createContext, useContext } from "react";

export type AuthState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "signedOut"; previousUid?: string }
  | { status: "unverified" | "onboarding" | "ready" | "deleting"; user: User };

type Auth = AuthState & { finishOnboarding: (user: User) => void };

export const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}

export function useUser() {
  const auth = useAuth();
  if (!("user" in auth)) throw new Error("useUser needs a signed-in user");
  return auth.user;
}
