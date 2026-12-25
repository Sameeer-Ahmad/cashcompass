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
import {
  createProfile,
  defaultSettings,
  getNameError,
  type CardMode,
} from "@/lib/profile";

type Step = "income" | "plan" | "card";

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
  const [cardMode, setCardMode] = useState<CardMode>(defaultSettings.cardMode);
  const [errors, setErrors] = useState<Errors>({});
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useFocusFirstError(errors);

  const incomeInPaise = getOptionalAmount(income) ?? null;
  const date = salaryDate || getLatestPayday(today, payday);
  const steps: Step[] = incomeInPaise
    ? ["income", "plan", "card"]
    : ["income", "card"];
  const stepNumber = steps.indexOf(step) + 1;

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
    } else {
      setDraft(undefined);
      goTo("card");
    }
  }

  function finishPlanStep() {
    setShowPlanErrors(true);
    const plan = draft && readDraft(draft);
    if (plan && incomeInPaise && getUnplanned(plan, incomeInPaise) >= 0)
      goTo("card");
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
          cardMode,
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
    else if (step === "plan") finishPlanStep();
    else void finish();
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

  function renderCardStep() {
    return (
      <ChoiceGroup
        label="How do you add credit card spending?"
        className="grid grid-cols-1"
      >
        <Choice
          name="card-mode"
          checked={cardMode === "purchases"}
          onChange={() => setCardMode("purchases")}
          className="flex-col items-start gap-0.5 px-4 py-3 text-left"
        >
          Each purchase
          <span className="font-normal text-muted">
            Add what you buy, when you buy it. We warn you before the card bill
            counts it again.
          </span>
        </Choice>
        <Choice
          name="card-mode"
          checked={cardMode === "bill"}
          onChange={() => setCardMode("bill")}
          className="flex-col items-start gap-0.5 px-4 py-3 text-left"
        >
          Only the bill
          <span className="font-normal text-muted">
            Add one expense when you pay the card bill.
          </span>
        </Choice>
      </ChoiceGroup>
    );
  }

  const titles = {
    income: "Set up CashCompass",
    plan: "Plan your month",
    card: "Do you use a credit card?",
  };

  return (
    <>
      <PageHeader
        title={titles[step]}
        description={`Step ${stepNumber} of ${steps.length}. You can change all of this later.`}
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
        {step === "card" && renderCardStep()}
        <div className="grid gap-2">
          <Button type="submit" disabled={isSaving}>
            {step !== "card" && "Continue"}
            {step === "card" && (isSaving ? "Saving…" : "Finish")}
          </Button>
          {step === "income" ? (
            <Button variant="link" onClick={() => signOut(auth)}>
              Log out
            </Button>
          ) : (
            <Button
              variant="link"
              disabled={isSaving}
              onClick={() => goTo(steps[stepNumber - 2])}
            >
              Back
            </Button>
          )}
        </div>
      </form>
    </>
  );
}

export { OnboardingPage as Component };
