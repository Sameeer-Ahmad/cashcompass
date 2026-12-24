import { FirebaseError } from "firebase/app";
import { signOut } from "firebase/auth";
import { useState, type SubmitEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import {
  createProfile,
  maxIncomeInPaise,
  maxNameLength,
} from "@/features/profile/profile";
import { useAuth, useUser } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { auth } from "@/lib/firebase";
import { rupeesToPaise } from "@/lib/money";

type Errors = { name?: string; income?: string; form?: string };

function OnboardingPage() {
  const user = useUser();
  const { finishOnboarding } = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useFocusFirstError(errors);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const income = String(data.get("income")).trim();
    const incomeInPaise = income ? rupeesToPaise(income) : null;

    const found: Errors = {};
    if (!name) found.name = "Enter your name.";
    else if (name.length > maxNameLength)
      found.name = `Use at most ${maxNameLength} characters.`;

    if (incomeInPaise === undefined)
      found.income = "Enter an amount like 50000 or 50,000.50.";
    else if (incomeInPaise !== null && incomeInPaise > maxIncomeInPaise)
      found.income = "Enter an amount up to ₹100 crore.";

    setErrors(found);
    if (found.name || incomeInPaise === undefined || found.income) return;

    setIsSaving(true);
    try {
      await createProfile(user.uid, {
        name,
        monthlyIncomeInPaise: incomeInPaise,
      });
      finishOnboarding(user);
    } catch (error) {
      const isOffline =
        error instanceof FirebaseError && error.code === "unavailable";
      setErrors({
        form: isOffline
          ? "Can't connect. Check your internet and try again."
          : "Something went wrong. Please try again.",
      });
      setIsSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Set up CashCompass"
        description="Two quick questions before you start."
      />
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 grid gap-4"
      >
        {errors.form && <FormMessage>{errors.form}</FormMessage>}
        <TextField
          label="Your name"
          name="name"
          autoComplete="name"
          defaultValue={user.displayName ?? ""}
          error={errors.name}
        />
        <TextField
          label="Monthly income in ₹ (optional)"
          name="income"
          inputMode="decimal"
          autoComplete="off"
          hint="You can leave this empty."
          error={errors.income}
        />
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : "Continue"}
        </Button>
        <Button variant="link" onClick={() => signOut(auth)}>
          Log out
        </Button>
      </form>
    </>
  );
}

export { OnboardingPage as Component };
