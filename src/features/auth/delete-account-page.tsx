import { FirebaseError } from "firebase/app";
import { useState, type SubmitEvent } from "react";
import { Navigate } from "react-router";
import { LoadingPage } from "@/app/loading-page";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { AuthCard } from "@/features/auth/auth-card";
import { getAuthErrors } from "@/features/auth/auth-errors";
import { confirmIdentity, deleteAccount } from "@/features/auth/delete-account";
import { signInAuth } from "@/features/auth/sign-in";
import { useAuth } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { getTryAgainText } from "@/lib/text";

const confirmWord = "DELETE";

type Errors = { word?: string; password?: string; form?: string };

function getIdentityErrors(error: unknown): Errors {
  switch (error instanceof FirebaseError && error.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return {};
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return { password: "That password isn't right. Please try again." };
    case "auth/user-mismatch":
      return {
        form: "That's another Google account. Pick the one you use here.",
      };
    default:
      return getAuthErrors(error);
  }
}

function DeleteAccountPage() {
  const authState = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState<
    "asking" | "deleting" | "unfinished" | "deleted"
  >("asking");
  const formRef = useFocusFirstError(errors);

  if (progress === "deleted")
    return (
      <AuthCard>
        <PageHeader
          title="Your account is deleted"
          description="Your login and everything you added are gone. Thank you for trying CashCompass."
        />
        <TextLink to="/signup" className="mt-2 flex justify-center">
          Create a new account
        </TextLink>
      </AuthCard>
    );

  if (progress === "asking") {
    if (authState.status === "loading") return <LoadingPage />;
    if (!("user" in authState) || authState.status === "unverified")
      return <Navigate to="/login" replace />;
  }

  // Another tab logs this one out on the way, so finishing uses the login that is
  // kept for deleting.
  const user = "user" in authState ? authState.user : signInAuth.currentUser;
  const hasPassword = user?.providerData.some(
    ({ providerId }) => providerId === "password",
  );
  const isDeleting = progress === "deleting";
  const isUnfinished =
    progress === "unfinished" || authState.status === "deleting";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const isConfirmed =
      String(data.get("word")).trim().toUpperCase() === confirmWord;

    const found: Errors = {
      word: isConfirmed ? undefined : `Type ${confirmWord} to confirm.`,
      password: hasPassword && !password ? "Enter your password." : undefined,
    };
    setErrors(found);
    if (found.word || found.password) return;

    setProgress("deleting");
    try {
      await confirmIdentity(user, hasPassword ? password : undefined);
    } catch (error) {
      setErrors(getIdentityErrors(error));
      setProgress(progress);
      return;
    }
    try {
      await deleteAccount();
      setProgress("deleted");
    } catch {
      setErrors({
        form: `We couldn't delete everything. ${getTryAgainText()}`,
      });
      setProgress("unfinished");
    }
  }

  return (
    <AuthCard>
      <PageHeader
        title={
          isUnfinished ? "Finish deleting your account" : "Delete your account"
        }
        description={
          isUnfinished
            ? "Your login is still here, and some of your data may be too. Confirm once more to remove everything."
            : "This removes your login and everything you added: transactions, accounts, budget, goals, bills, repeating transactions and settings. You can't undo it."
        }
      />
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 grid gap-4"
      >
        {errors.form && <FormMessage>{errors.form}</FormMessage>}
        <p className="wrap-anywhere">
          You're deleting{" "}
          <strong className="font-semibold">{user?.email}</strong>
        </p>
        {!isUnfinished && (
          <p className="text-xs text-muted">
            Want to keep your transactions? Download them in Settings first.
          </p>
        )}
        <TextField
          label={`Type ${confirmWord} to confirm`}
          name="word"
          autoComplete="off"
          autoCapitalize="characters"
          error={errors.word}
        />
        {hasPassword && (
          <PasswordField
            label="Your password"
            name="password"
            autoComplete="current-password"
            error={errors.password}
          />
        )}
        <Button
          type="submit"
          disabled={isDeleting}
          className="bg-danger text-background enabled:hover:bg-danger/90"
        >
          {isDeleting && "Deleting…"}
          {!isDeleting &&
            (hasPassword
              ? "Delete my account"
              : "Confirm with Google and delete")}
        </Button>
        {!isDeleting && !isUnfinished && (
          <TextLink to="/settings" className="justify-self-center">
            Keep my account
          </TextLink>
        )}
      </form>
    </AuthCard>
  );
}

export { DeleteAccountPage as Component };
