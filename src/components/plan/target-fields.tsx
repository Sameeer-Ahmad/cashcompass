import { Amount } from "@/components/ui/amount";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Segments } from "@/components/ui/segments";
import { TextField } from "@/components/ui/text-field";
import {
  convertTargets,
  getSuggestedTargets,
  getTargetInPaise,
  getUnplanned,
  targetNames,
  targets,
  toPercent,
  type PlanTargets,
  type TargetName,
} from "@/lib/plan";
import {
  getTargetError,
  isSuggested,
  readDraft,
  toDraft,
  type PlanDraft,
} from "@/lib/plan-draft";

type TargetFieldsProps = {
  income: number;
  draft: PlanDraft;
  onChange: (draft: PlanDraft) => void;
  showErrors: boolean;
};

export function TargetFields({
  income,
  draft,
  onChange,
  showErrors,
}: TargetFieldsProps) {
  const plan = readDraft(draft);
  const unplanned = plan && getUnplanned(plan, income);

  function changeUnit(unit: PlanTargets["unit"]) {
    const current = plan ?? getSuggestedTargets(income);
    onChange(toDraft(convertTargets(current, unit, income)));
  }

  function takeFromWants(plan: PlanTargets, excess: number) {
    const part =
      plan.unit === "rupees"
        ? excess
        : Math.ceil((excess / income) * 1000) / 10;
    const wants = Math.max(0, Math.round((plan.wants - part) * 10) / 10);
    onChange(toDraft({ ...plan, wants }));
  }

  function renderField(name: TargetName) {
    const { label, hint } = targets[name];
    const inPaise = plan && getTargetInPaise(plan, name, income);
    const fieldProps = {
      label,
      value: draft.texts[name],
      error: showErrors ? getTargetError(draft, name) : undefined,
      hint,
    };
    const change = (text: string) =>
      onChange({ ...draft, texts: { ...draft.texts, [name]: text } });

    if (draft.unit === "rupees")
      return (
        <div key={name}>
          <AmountField {...fieldProps} onValueChange={change} />
          {inPaise !== undefined && (
            <p className="mt-0.5 text-sm text-muted">
              {toPercent(inPaise, income)}% of your income
            </p>
          )}
        </div>
      );
    return (
      <TextField
        key={name}
        {...fieldProps}
        inputMode="decimal"
        autoComplete="off"
        onChange={(event) => change(event.target.value)}
        className="pr-32 tabular-nums"
        action={
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted tabular-nums">
            %
            {inPaise !== undefined && (
              <span className="ml-1.5">
                · <Amount paise={inPaise} />
              </span>
            )}
          </span>
        }
      />
    );
  }

  return (
    <>
      <p className="text-sm text-muted">
        Based on <Amount paise={income} /> a month. This is a general guide, not
        financial advice.
      </p>
      <Segments
        label="Set targets in"
        options={{ percent: "Percent", rupees: "Rupees" }}
        value={draft.unit}
        onChange={changeUnit}
      />
      {targetNames.map(renderField)}
      <output className="block text-sm">
        {plan && unplanned === 0 && "All of your income has a place."}
        {plan && unplanned !== undefined && unplanned > 0 && (
          <>
            <Amount paise={unplanned} /> of your income isn't planned yet.
          </>
        )}
        {plan && unplanned !== undefined && unplanned < 0 && (
          <span className="block rounded-lg border border-danger bg-danger/10 p-3">
            <span className="block font-medium text-danger">
              This is <Amount paise={-unplanned} /> more than your income.
            </span>
            {getTargetInPaise(plan, "wants", income) >= -unplanned && (
              <Button
                variant="secondary"
                onClick={() => takeFromWants(plan, -unplanned)}
                className="mt-2"
              >
                Take it from Wants
              </Button>
            )}
          </span>
        )}
      </output>
      {!(plan && isSuggested(plan, income)) && (
        <Button
          variant="link"
          onClick={() => onChange(toDraft(getSuggestedTargets(income)))}
          className="justify-self-start px-0"
        >
          Use the suggested plan
        </Button>
      )}
    </>
  );
}
