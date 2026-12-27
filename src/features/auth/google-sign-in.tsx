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
    <div className="mt-6 grid gap-4">
      {error && <FormMessage>{error}</FormMessage>}
      <Button
        variant="secondary"
        onClick={handleClick}
        className="border border-border-strong bg-transparent text-foreground enabled:hover:bg-foreground/5"
      >
        <img src={googleLogo} alt="" className="size-5" />
        {isWaiting ? "Waiting for Google…" : "Continue with Google"}
      </Button>
      <div className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border-strong after:h-px after:flex-1 after:bg-border-strong">
        or use your email
      </div>
    </div>
  );
}
