import { onIdTokenChanged, type User } from "firebase/auth";
import { useEffect, useState, type ReactNode } from "react";
import { AuthContext, type AuthState } from "@/hooks/use-auth";
import { auth } from "@/lib/firebase";

async function getStatus(user: User) {
  const { claims } = await user.getIdTokenResult();
  if (!claims.email_verified) {
    if (!user.emailVerified) return "unverified";
    // Verified after this token was made. The database needs a new one.
    await user.getIdToken(true);
  }

  const { hasProfile } = await import("@/features/profile/profile");
  return (await hasProfile(user.uid)) ? "ready" : "onboarding";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    let checkedUid: string | undefined;
    let previousUid: string | undefined;

    async function checkUser(user: User) {
      checkedUid = user.uid;
      previousUid = user.uid;
      const status = await getStatus(user).catch(() => "error" as const);

      // They signed out or someone else signed in while this was loading.
      if (checkedUid !== user.uid) return;

      setState(status === "error" ? { status } : { status, user });
      if (status === "error" || status === "unverified") checkedUid = undefined;
    }

    return onIdTokenChanged(auth, (user) => {
      if (!user) {
        checkedUid = undefined;
        setState({ status: "signedOut", previousUid });
        return;
      }

      // Tokens are renewed every hour, which changes nothing for this user.
      if (user.uid === checkedUid) return;

      // Hide the previous user's pages as soon as someone else signs in.
      setState((state) =>
        "user" in state && state.user.uid !== user.uid
          ? { status: "loading" }
          : state,
      );
      void checkUser(user);
    });
  }, []);

  function finishOnboarding(user: User) {
    setState((state) =>
      state.status === "onboarding" && state.user === user
        ? { status: "ready", user }
        : state,
    );
  }

  return (
    <AuthContext value={{ ...state, finishOnboarding }}>{children}</AuthContext>
  );
}
