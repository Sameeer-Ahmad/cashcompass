import { signOut } from "firebase/auth";
import { useEffect, useEffectEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { AuthCard } from "@/features/auth/auth-card";
import { getAuthErrors } from "@/features/auth/auth-errors";
import {
  getSecondsToWait,
  sendVerificationEmail,
  type VerifyEmailState,
} from "@/features/auth/verification-email";
import { useUser } from "@/hooks/use-auth";
import { auth } from "@/lib/firebase";

type Message = { tone: "error" | "success"; text?: string };

function VerifyEmailPage() {
  const user = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as VerifyEmailState;

  const [secondsToWait, setSecondsToWait] = useState(() =>
    getSecondsToWait(state),
  );
  const [pending, setPending] = useState<"check" | "send">();
  const [message, setMessage] = useState<Message | undefined>(
    state.sendFailed
      ? { tone: "error", text: "We couldn't send the email. Send it again." }
      : undefined,
  );

  function showError(error: unknown) {
    setMessage({ tone: "error", text: getAuthErrors(error).form });
    setPending(undefined);
  }

  async function checkStatus() {
    setPending("check");
    setMessage(undefined);
    try {
      await user.reload();
      // The app opens by itself as soon as the email is verified.
      if (user.emailVerified) return;
      setMessage({
        tone: "error",
        text: "Your email isn't verified yet. Open the link, then try again.",
      });
      setPending(undefined);
    } catch (error) {
      showError(error);
    }
  }

  async function sendAgain() {
    setPending("send");
    setMessage(undefined);
    try {
      const newState = await sendVerificationEmail(user);
      setSecondsToWait(getSecondsToWait(newState));
      setMessage({ tone: "success", text: "We've sent you a new link." });
      setPending(undefined);
      await navigate(".", { replace: true, state: { ...state, ...newState } });
    } catch (error) {
      showError(error);
    }
  }

  const isCoolingDown = secondsToWait > 0;
  const updateSecondsToWait = useEffectEvent(() =>
    setSecondsToWait(getSecondsToWait(state)),
  );
  useEffect(() => {
    if (!isCoolingDown) return;
    const timer = setInterval(() => updateSecondsToWait(), 1000);
    return () => clearInterval(timer);
  }, [isCoolingDown]);

  function getSendLabel() {
    if (pending === "send") return "Sending…";
    if (isCoolingDown) return `Send again in ${secondsToWait}s`;
    return "Send the email again";
  }

  return (
    <AuthCard>
      <PageHeader
        title="Verify your email"
        description="Open the link we email you, then come back here. It may be in your spam folder."
      />
      <p className="mt-4 text-center font-semibold wrap-anywhere">
        {user.email}
      </p>
      <div className="mt-6 grid gap-4">
        {message?.text && (
          <FormMessage tone={message.tone}>{message.text}</FormMessage>
        )}
        <Button disabled={pending !== undefined} onClick={checkStatus}>
          {pending === "check" ? "Checking…" : "I've verified my email"}
        </Button>
        <Button
          variant="secondary"
          disabled={pending !== undefined || isCoolingDown}
          onClick={sendAgain}
        >
          {getSendLabel()}
        </Button>
        <Button variant="link" onClick={() => signOut(auth)}>
          Log out
        </Button>
      </div>
    </AuthCard>
  );
}

export { VerifyEmailPage as Component };
