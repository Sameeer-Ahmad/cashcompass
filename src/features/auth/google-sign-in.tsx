import { FirebaseError } from "firebase/app";
import { useState } from "react";
import googleLogo from "@/assets/google.svg";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { getAuthErrors } from "@/features/auth/auth-errors";
import { signInWithGoogle } from "@/features/auth/sign-in";

export function GoogleSignIn() {
  const [error, setError] = useState<string>();
  const [isWaiting, setIsWaiting] = useState(false);

  async function handleClick() {
    setError(undefined);
    setIsWaiting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code = error instanceof FirebaseError && error.code;
      // A second click opened a new window, which is still waiting.
      if (code === "auth/cancelled-popup-request") return;
      setIsWaiting(false);
      if (code !== "auth/popup-closed-by-user")
        setError(getAuthErrors(error).form);
    }
  }

  return (
    <div className="mt-4 grid gap-4">
      <div className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-border-strong after:h-px after:flex-1 after:bg-border-strong">
        or
      </div>
      {error && <FormMessage>{error}</FormMessage>}
      <Button variant="secondary" onClick={handleClick}>
        <img src={googleLogo} alt="" className="size-5" />
        {isWaiting ? "Waiting for Google…" : "Continue with Google"}
      </Button>
    </div>
  );
}
