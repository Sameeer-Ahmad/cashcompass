import { useLocation, useNavigate } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { AuthForm } from "@/features/auth/auth-form";
import { GoogleSignIn } from "@/features/auth/google-sign-in";
import { createAccount, enterApp } from "@/features/auth/sign-in";
import {
  sendVerificationEmail,
  type VerifyEmailState,
} from "@/features/auth/verification-email";

function SignupPage() {
  const navigate = useNavigate();
  const { state } = useLocation();

  async function signUp(email: string, password: string) {
    const user = await createAccount(email, password);
    let emailState: VerifyEmailState;
    try {
      emailState = await sendVerificationEmail(user);
    } catch {
      // The account exists by now, so the next page offers to send it again.
      emailState = { sendFailed: true };
    }
    // The redirect after signing in takes this state to the next page.
    await navigate(".", {
      replace: true,
      state: { ...state, ...emailState },
      flushSync: true,
    });
    await enterApp(user);
  }

  return (
    <>
      <AuthCard>
        <PageHeader
          title="Create your account"
          description="Start tracking your money."
        />
        <GoogleSignIn />
        <AuthForm
          submitLabel="Create account"
          submittingLabel="Creating account…"
          password="new"
          onSubmit={signUp}
        />
      </AuthCard>
      <p className="mt-2 text-center text-sm text-muted">
        Already have an account?{" "}
        <TextLink to="/login" state={state} className="px-1">
          Log in
        </TextLink>
      </p>
    </>
  );
}

export { SignupPage as Component };
