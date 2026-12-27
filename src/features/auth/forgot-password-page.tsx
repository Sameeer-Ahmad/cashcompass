import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { useLocation } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { FormMessage } from "@/components/ui/form-message";
import { TextLink } from "@/components/ui/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { AuthForm } from "@/features/auth/auth-form";
import { auth } from "@/lib/firebase";

function ForgotPasswordPage() {
  const { state } = useLocation();
  const [sentTo, setSentTo] = useState<string>();

  async function sendLink(email: string) {
    await sendPasswordResetEmail(auth, email, {
      url: `${window.location.origin}/login`,
    });
    setSentTo(email);
  }

  return (
    <>
      <AuthCard>
        <PageHeader
          title="Reset your password"
          description="Get a link to choose a new password."
        />
        {sentTo ? (
          <div className="mt-6">
            <FormMessage tone="success">
              {`If an account exists for ${sentTo}, we've sent a link. It may be in your spam folder.`}
            </FormMessage>
          </div>
        ) : (
          <AuthForm
            submitLabel="Send link"
            submittingLabel="Sending…"
            onSubmit={sendLink}
          />
        )}
      </AuthCard>
      <TextLink to="/login" state={state} className="mt-2 flex justify-center">
        Back to log in
      </TextLink>
    </>
  );
}

export { ForgotPasswordPage as Component };
