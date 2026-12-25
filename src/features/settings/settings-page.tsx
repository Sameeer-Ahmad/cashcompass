import { signOut } from "firebase/auth";
import { Download } from "lucide-react";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Segments } from "@/components/ui/segments";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { useUser } from "@/hooks/use-auth";
import { useExport } from "@/hooks/use-export";
import { useSave } from "@/hooks/use-save";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { getTrackedCards } from "@/lib/accounts";
import { auth } from "@/lib/firebase";
import {
  getOptionalAmount,
  getOptionalAmountError,
  paiseToText,
} from "@/lib/money";
import { getNameError, updateProfile, type Profile } from "@/lib/profile";

const paydayHints = {
  start: "Your salary counts for the month it arrives in.",
  end: "Salary paid at the end of a month counts for the next month, when you spend it.",
};

const cardModeHints = {
  purchases:
    "You add what you buy with the card. We warn you before a card bill counts it again.",
  bill: "You only add the card bill when you pay it.",
};

const trackedCardHint =
  "You track a card in Bank & cash, so what you buy with it counts right away, and paying it doesn't.";

function SettingsPage() {
  const { uid, email } = useUser();
  const { profile, accounts } = useUserData();
  const hasCard = getTrackedCards(accounts).length > 0;
  const { theme, changeTheme } = useTheme();
  const { exportEverything, isExporting } = useExport();
  const save = useSave();
  const showToast = useToast();

  function change(changes: Partial<Profile>, message: string) {
    save(updateProfile(uid, changes), "We couldn't save that setting");
    showToast({ message });
  }

  return (
    <>
      <PageHeader title="Settings" />
      <Sheet>
        <Section title="Appearance">
          <Row title="Theme">
            <Segments
              label="Theme"
              options={{ light: "Light", dark: "Dark" }}
              value={theme}
              onChange={changeTheme}
            />
          </Row>
          <Row title="Week starts on" hint="Used for the bills due this week.">
            <Segments
              label="Week starts on"
              options={{ monday: "Monday", sunday: "Sunday" }}
              value={profile.weekStart}
              onChange={(weekStart) =>
                change(
                  { weekStart },
                  `Weeks start on ${weekStart === "monday" ? "Monday" : "Sunday"}`,
                )
              }
            />
          </Row>
        </Section>

        <Section title="Money">
          <IncomeForm
            key={profile.monthlyIncomeInPaise}
            income={profile.monthlyIncomeInPaise}
            onSave={(monthlyIncomeInPaise) =>
              change({ monthlyIncomeInPaise }, "Monthly income saved")
            }
          />
          <Row title="Payday" hint={paydayHints[profile.payday]}>
            <Segments
              label="Payday"
              options={{ start: "Start of month", end: "End of month" }}
              value={profile.payday}
              onChange={(payday) =>
                change(
                  { payday },
                  "Payday saved. Salaries you already added stay in their month.",
                )
              }
            />
          </Row>
          <Row
            title="Credit card"
            hint={hasCard ? trackedCardHint : cardModeHints[profile.cardMode]}
          >
            {!hasCard && (
              <Segments
                label="Credit card"
                options={{ purchases: "Each purchase", bill: "Only the bill" }}
                value={profile.cardMode}
                onChange={(cardMode) =>
                  change({ cardMode }, "Card setting saved")
                }
              />
            )}
          </Row>
        </Section>

        <Section title="Categories and payment methods">
          <Row title="Categories" hint="Names, icons and usual monthly limits.">
            <TextLink to="/settings/categories">Edit categories</TextLink>
          </Row>
          <Row title="Payment methods" hint="The ways you pay.">
            <TextLink to="/settings/payment-methods">
              Edit payment methods
            </TextLink>
          </Row>
        </Section>

        <Section title="Your data">
          <Row
            title="Download everything"
            hint="Everything you added, in a file you can open in Excel. It isn't locked, so keep it somewhere safe."
          >
            <Button
              variant="secondary"
              disabled={isExporting}
              onClick={() => void exportEverything()}
            >
              <Download className="size-4" aria-hidden />
              {isExporting ? "Getting them…" : "Download"}
            </Button>
          </Row>
          <Row
            title="Add from a file"
            hint="A bank statement or a file from CashCompass."
          >
            <TextLink to="/settings/import">Choose a file</TextLink>
          </Row>
        </Section>

        <Section title="Account">
          <NameForm
            key={profile.name}
            name={profile.name}
            onSave={(name) => change({ name }, "Name saved")}
          />
          <Row title="Logged in as" hint={email ?? undefined}>
            <Button variant="secondary" onClick={() => signOut(auth)}>
              Log out
            </Button>
          </Row>
          <Row
            title="Delete account"
            hint="Removes your account and everything in it, for good."
          >
            <TextLink to="/settings/delete-account" className="text-danger">
              Delete account
            </TextLink>
          </Row>
        </Section>
      </Sheet>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SheetSection className="grid grid-cols-1 gap-6 lg:grid-cols-[14rem_1fr]">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="grid grid-cols-1 gap-6">{children}</div>
    </SheetSection>
  );
}

function Row({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-x-6 gap-y-2 sm:flex-row sm:items-center">
      <div className="min-w-0 sm:max-w-sm">
        <h3 className="font-medium">{title}</h3>
        {hint && <p className="text-sm wrap-anywhere text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function IncomeForm({
  income,
  onSave,
}: {
  income: number | null;
  onSave: (income: number | null) => void;
}) {
  const [text, setText] = useState(income ? paiseToText(income) : "");
  const [error, setError] = useState<string>();
  const amount = getOptionalAmount(text);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = getOptionalAmountError(text);
    setError(found);
    if (!found) onSave(amount ?? null);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
    >
      <AmountField
        label="Monthly income"
        hint="What you take home. Your targets use it until your salary is added."
        value={text}
        onValueChange={setText}
        error={error}
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={amount === income}
        className="sm:mt-6.5 sm:self-start"
      >
        Save
      </Button>
    </form>
  );
}

function NameForm({
  name,
  onSave,
}: {
  name: string;
  onSave: (name: string) => void;
}) {
  const [text, setText] = useState(name);
  const [error, setError] = useState<string>();
  const newName = text.trim();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = getNameError(newName);
    setError(found);
    if (!found) onSave(newName);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
    >
      <TextField
        label="Your name"
        autoComplete="name"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={error}
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={newName === name}
        className="sm:mt-6.5 sm:self-start"
      >
        Save
      </Button>
    </form>
  );
}

export { SettingsPage as Component };
