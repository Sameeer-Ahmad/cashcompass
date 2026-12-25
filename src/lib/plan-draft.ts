import { getAmountError, paiseToText, rupeesToPaise } from "@/lib/money";
import {
  getSuggestedTargets,
  targetNames,
  type PlanTargets,
  type TargetName,
} from "@/lib/plan";

// The targets while they are typed, so a field can be empty or half done.
export type PlanDraft = {
  unit: PlanTargets["unit"];
  texts: Record<TargetName, string>;
};

export function toDraft(plan: PlanTargets): PlanDraft {
  const texts = targetNames.map((name) => [
    name,
    plan.unit === "rupees" ? paiseToText(plan[name]) : String(plan[name]),
  ]);
  return { unit: plan.unit, texts: Object.fromEntries(texts) };
}

export function getTargetError({ unit, texts }: PlanDraft, name: TargetName) {
  const text = texts[name].trim();
  if (unit === "rupees")
    return rupeesToPaise(text) === 0 ? undefined : getAmountError(text);
  if (!/^\d{1,3}(\.\d)?$/.test(text) || Number(text) > 100)
    return "Enter a number from 0 to 100, like 12.5.";
}

export function readDraft(draft: PlanDraft): PlanTargets | undefined {
  if (targetNames.some((name) => getTargetError(draft, name))) return undefined;
  const values = targetNames.map((name) => [
    name,
    draft.unit === "rupees"
      ? rupeesToPaise(draft.texts[name])
      : Number(draft.texts[name]),
  ]);
  return { unit: draft.unit, ...Object.fromEntries(values) };
}

// The suggested plan isn't saved, so it keeps following the income.
export function isSuggested(plan: PlanTargets, income: number) {
  const suggested = getSuggestedTargets(income);
  return (
    plan.unit === suggested.unit &&
    targetNames.every((name) => plan[name] === suggested[name])
  );
}
