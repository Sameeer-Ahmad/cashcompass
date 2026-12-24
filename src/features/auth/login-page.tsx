import { signInWithEmailAndPassword } from "firebase/auth";
import { useLocation } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";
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
      <PageHeader title="Log in" description="Log in to your account." />
      <AuthForm
        password="current"
        submitLabel="Log in"
        submittingLabel="Logging in…"
        onSubmit={logIn}
      />
      <GoogleSignIn />
      <div className="mt-4 flex flex-wrap justify-between gap-x-4">
        <TextLink to="/signup" state={state}>
          Create an account
        </TextLink>
        <TextLink to="/forgot-password" state={state}>
          Forgot password?
        </TextLink>
      </div>
    </>
  );
}

export { LoginPage as Component };
