import { FirebaseError } from "firebase/app";
import { signOut } from "firebase/auth";
import { useState, type SubmitEvent } from "react";
import { DateField } from "@/components/date-picker";
import { PageHeader } from "@/components/layout/page-header";
import { TargetFields } from "@/components/plan/target-fields";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { AuthCard } from "@/features/auth/auth-card";
import { useAuth, useUser } from "@/hooks/use-auth";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { formatMonthName, getToday } from "@/lib/dates";
import { auth } from "@/lib/firebase";
import { getOptionalAmount, getOptionalAmountError } from "@/lib/money";
import { getLatestPayday, getSalaryMonth, type Payday } from "@/lib/payday";
import { getSuggestedTargets, getUnplanned } from "@/lib/plan";
import {
  isSuggested,
  readDraft,
  toDraft,
  type PlanDraft,
} from "@/lib/plan-draft";
import { createProfile, defaultSettings, getNameError } from "@/lib/profile";

type Step = "income" | "plan";

type Errors = { name?: string; income?: string; form?: string };

function OnboardingPage() {
  const user = useUser();
  const { finishOnboarding } = useAuth();
  const today = getToday();

  const [step, setStep] = useState<Step>("income");
  const [name, setName] = useState(user.displayName ?? "");
  const [income, setIncome] = useState("");
  const [payday, setPayday] = useState<Payday>(defaultSettings.payday);
  const [hasSalary, setHasSalary] = useState(false);
  const [salaryDate, setSalaryDate] = useState("");
  const [draft, setDraft] = useState<PlanDraft>();
  const [showPlanErrors, setShowPlanErrors] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useFocusFirstError(errors);

  const incomeInPaise = getOptionalAmount(income) ?? null;
  const date = salaryDate || getLatestPayday(today, payday);
  const isLastStep = step === "plan" || !incomeInPaise;

  function goTo(newStep: Step) {
    setErrors({});
    setShowPlanErrors(false);
    setStep(newStep);
    window.scrollTo(0, 0);
  }

  function finishIncomeStep() {
    const found: Errors = {
      name: getNameError(name.trim()),
      income: getOptionalAmountError(income),
    };
    setErrors(found);
    if (found.name || found.income) return;

    if (incomeInPaise) {
      setDraft(toDraft(getSuggestedTargets(incomeInPaise)));
      goTo("plan");
    } else void finish();
  }

  function finishPlanStep() {
    setShowPlanErrors(true);
    const plan = draft && readDraft(draft);
    if (plan && incomeInPaise && getUnplanned(plan, incomeInPaise) >= 0)
      void finish();
  }

  async function finish() {
    const plan = (draft && readDraft(draft)) ?? null;
    setErrors({});
    setIsSaving(true);
    try {
      await createProfile(
        user.uid,
        {
          ...defaultSettings,
          name: name.trim(),
          monthlyIncomeInPaise: incomeInPaise,
          payday,
          plan:
            plan && incomeInPaise && !isSuggested(plan, incomeInPaise)
              ? plan
              : null,
        },
        hasSalary && incomeInPaise
          ? {
              type: "income",
              source: "salary",
              amountInPaise: incomeInPaise,
              date,
              month: getSalaryMonth(date, payday),
              note: "",
              accountId: null,
            }
          : undefined,
      );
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

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === "income") finishIncomeStep();
    else finishPlanStep();
  }

  function renderIncomeStep() {
    return (
      <>
        <TextField
          label="Your name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <AmountField
          label="Monthly income (optional)"
          name="income"
          hint="What you take home each month. You can add it later."
          value={income}
          onValueChange={setIncome}
          error={errors.income}
        />
        {incomeInPaise !== null && (
          <>
            <ChoiceGroup
              label="When are you paid?"
              hint={
                payday === "start"
                  ? "Your salary counts for the month it arrives in."
                  : "Your salary counts for the next month, when you spend it."
              }
              className="grid grid-cols-2"
            >
              <Choice
                name="payday"
                checked={payday === "start"}
                onChange={() => setPayday("start")}
              >
                Start of month
              </Choice>
              <Choice
                name="payday"
                checked={payday === "end"}
                onChange={() => setPayday("end")}
              >
                End of month
              </Choice>
            </ChoiceGroup>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                checked={hasSalary}
                onChange={(event) => setHasSalary(event.target.checked)}
                className="size-5 accent-primary"
              />
              I already got my salary for{" "}
              {formatMonthName(getSalaryMonth(date, payday))}
            </label>
            {hasSalary && (
              <DateField
                label="When did it arrive?"
                value={date}
                latest={today}
                weekStart={defaultSettings.weekStart}
                onChange={setSalaryDate}
              />
            )}
          </>
        )}
      </>
    );
  }

  return (
    <AuthCard>
      <PageHeader
        title={step === "income" ? "Set up CashCompass" : "Plan your month"}
        description="You can change all of this later."
      />
      <form
        key={step}
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 grid grid-cols-1 gap-5"
      >
        {errors.form && <FormMessage>{errors.form}</FormMessage>}
        {step === "income" && renderIncomeStep()}
        {step === "plan" && draft && incomeInPaise && (
          <TargetFields
            income={incomeInPaise}
            draft={draft}
            onChange={setDraft}
            showErrors={showPlanErrors}
          />
        )}
        <div className="grid gap-2">
          <Button type="submit" disabled={isSaving}>
            {!isLastStep && "Continue"}
            {isLastStep && (isSaving ? "Saving…" : "Finish")}
          </Button>
          {step === "income" ? (
            <Button
              variant="link"
              disabled={isSaving}
              onClick={() => signOut(auth)}
            >
              Log out
            </Button>
          ) : (
            <Button
              variant="link"
              disabled={isSaving}
              onClick={() => goTo("income")}
            >
              Back
            </Button>
          )}
        </div>
      </form>
    </AuthCard>
  );
}

export { OnboardingPage as Component };
