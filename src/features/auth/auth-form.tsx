import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";
import {
  getAuthErrors,
  minPasswordLength,
  type AuthErrors,
} from "@/features/auth/auth-errors";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";

type AuthFormProps = {
  submitLabel: string;
  submittingLabel: string;
  password?: "current" | "new";
  onSubmit: (email: string, password: string) => Promise<void>;
};

export function AuthForm({
  submitLabel,
  submittingLabel,
  password: passwordType,
  onSubmit,
}: AuthFormProps) {
  const [errors, setErrors] = useState<AuthErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useFocusFirstError(errors);

  function validate(email: string, password: string) {
    const found: AuthErrors = {};
    if (!email) found.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(email))
      found.email = "Enter a valid email address.";

    if (!passwordType) return found;
    if (!password) found.password = "Enter your password.";
    else if (passwordType === "new" && password.length < minPasswordLength)
      found.password = `Use at least ${minPasswordLength} characters.`;

    return found;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password") ?? "");

    const found = validate(email, password);
    setErrors(found);
    if (found.email || found.password) return;

    setIsSubmitting(true);
    try {
      await onSubmit(email, password);
    } catch (error) {
      setErrors(getAuthErrors(error));
      setIsSubmitting(false);
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="mt-6 grid gap-4"
    >
      {errors.form && <FormMessage>{errors.form}</FormMessage>}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        error={errors.email}
      />
      {passwordType && (
        <PasswordField
          label="Password"
          name="password"
          autoComplete={`${passwordType}-password`}
          placeholder={
            passwordType === "new"
              ? `At least ${minPasswordLength} characters`
              : "Enter your password"
          }
          error={errors.password}
        />
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? submittingLabel : submitLabel}
      </Button>
    </form>
  );
}
