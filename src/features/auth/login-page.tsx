import { signInWithEmailAndPassword } from "firebase/auth";
import { useLocation } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { AuthForm } from "@/features/auth/auth-form";
import { GoogleSignIn } from "@/features/auth/google-sign-in";
import { auth } from "@/lib/firebase";

function LoginPage() {
  const { state } = useLocation();

  async function logIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  return (
    <>
      <AuthCard>
        <PageHeader
          title="Welcome back"
          pageName="Log in"
          description="Log in to see your money."
        />
        <GoogleSignIn />
        <AuthForm
          password="current"
          submitLabel="Log in"
          submittingLabel="Logging in…"
          onSubmit={logIn}
        />
        <TextLink
          to="/forgot-password"
          state={state}
          className="mt-2 -mb-2 flex justify-center"
        >
          Forgot password?
        </TextLink>
      </AuthCard>
      <p className="mt-2 text-center text-sm text-muted">
        Don't have an account?{" "}
        <TextLink to="/signup" state={state} className="px-1">
          Create an account
        </TextLink>
      </p>
    </>
  );
}

export { LoginPage as Component };
