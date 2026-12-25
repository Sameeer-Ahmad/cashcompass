import type { Category } from "@/lib/categories";
import { getSpentByCategory, type CategorySpend } from "@/lib/limits";
import type { Totals } from "@/lib/totals";
import type { Transaction } from "@/lib/transactions";

export const targets = {
  needs: {
    label: "Needs",
    hint: "Rent, bills, food, travel to work",
    doneWord: "spent",
    isSaving: false,
  },
  wants: {
    label: "Wants",
    hint: "Eating out, shopping, trips",
    doneWord: "spent",
    isSaving: false,
  },
  investments: {
    label: "Investments",
    hint: "SIPs, mutual funds and shares",
    doneWord: "invested",
    isSaving: true,
  },
  emergency: {
    label: "Emergency fund",
    hint: "For surprises: 3 to 6 months of spending",
    doneWord: "saved",
    isSaving: true,
  },
  other: {
    label: "Other savings",
    hint: "FD, gold, or saving up for something",
    doneWord: "saved",
    isSaving: true,
  },
};

export type TargetName = keyof typeof targets;
export const targetNames = Object.keys(targets) as TargetName[];

// Percentages have at most one decimal. Rupees are kept in paise.
export type PlanTargets = { unit: "percent" | "rupees" } & Record<
  TargetName,
  number
>;

const parts = {
  housing: { label: "Rent and EMIs" },
  bills: { label: "Other bills" },
  food: { label: "Groceries and food" },
  transport: { label: "Travel to work, fuel" },
  other: { label: "Health and other needs" },
};

type PartName = keyof typeof parts;
const partNames = Object.keys(parts) as PartName[];

const partOfCategory: Record<string, PartName> = {
  rent: "housing",
  loan: "housing",
  groceries: "food",
  food: "food",
  transport: "transport",
};

// A common starting point, in percent of the income. Needs are the sum of their
// parts. People who earn more can put more of it away.
const suggestedShares = [
  {
    belowRupees: 30_000,
    needs: { housing: 30, bills: 7, food: 15, transport: 5, other: 3 },
    rest: { wants: 25, investments: 5, emergency: 5, other: 5 },
  },
  {
    belowRupees: 60_000,
    needs: { housing: 28, bills: 6, food: 13, transport: 5, other: 3 },
    rest: { wants: 25, investments: 10, emergency: 5, other: 5 },
  },
  {
    belowRupees: 100_000,
    needs: { housing: 25, bills: 5, food: 12, transport: 5, other: 3 },
    rest: { wants: 25, investments: 15, emergency: 5, other: 5 },
  },
  {
    belowRupees: Infinity,
    needs: { housing: 25, bills: 5, food: 12, transport: 5, other: 3 },
    rest: { wants: 20, investments: 20, emergency: 5, other: 5 },
  },
];

// Rent is hard to change, and up to this share of the income is common.
const highHousingPercent = 30;

function getShares(income: number) {
  return (
    suggestedShares.find(({ belowRupees }) => income < belowRupees * 100) ??
    suggestedShares[suggestedShares.length - 1]
  );
}

function getNeedsShare(shares: ReturnType<typeof getShares>) {
  return partNames.reduce((sum, name) => sum + shares.needs[name], 0);
}

export function getSuggestedTargets(income: number): PlanTargets {
  const shares = getShares(income);
  return { unit: "percent", needs: getNeedsShare(shares), ...shares.rest };
}

export function getTargetInPaise(
  plan: PlanTargets,
  name: TargetName,
  income: number,
) {
  return plan.unit === "rupees"
    ? plan[name]
    : Math.round((income * plan[name]) / 100);
}

export function toPercent(part: number, whole: number) {
  return Math.round((part / whole) * 1000) / 10;
}

export function convertTargets(
  plan: PlanTargets,
  unit: PlanTargets["unit"],
  income: number,
): PlanTargets {
  if (plan.unit === unit) return plan;
  const converted = { ...plan, unit };
  for (const name of targetNames) {
    const paise = getTargetInPaise(plan, name, income);
    converted[name] =
      unit === "percent"
        ? toPercent(paise, income)
        : Math.round(paise / 100) * 100;
  }
  return converted;
}

// What is left of the income after all targets. Below zero, the plan doesn't fit.
export function getUnplanned(plan: PlanTargets, income: number) {
  const planned = targetNames.reduce(
    (sum, name) => sum + getTargetInPaise(plan, name, income),
    0,
  );
  const left = income - planned;
  // Rounding each target can add up to a few rupees.
  const rounding = Math.max(500, income * 0.0025);
  return Math.abs(left) <= rounding ? 0 : left;
}

type PlanLine = {
  label: string;
  target: number;
  actual: number;
  left: number;
  isOver: boolean;
};

export type Plan = {
  // What the percentages are taken from.
  income: number;
  isFromIncome: boolean;
  isCustom: boolean;
  targets: Record<TargetName, PlanLine>;
  parts: Record<PartName, PlanLine>;
};

function getTargetName({ id, type }: Category): TargetName {
  if (type === "wants") return "wants";
  if (type !== "savings") return "needs";
  if (id === "investments") return "investments";
  return id === "emergency-fund" ? "emergency" : "other";
}

function getPartName({ id, type }: Category): PartName {
  return partOfCategory[id] ?? (type === "bills" ? "bills" : "other");
}

export function getPlan({
  transactions,
  categories,
  totals,
  usualIncome,
  ownTargets,
}: {
  transactions: Transaction[];
  categories: Category[];
  totals: Totals;
  usualIncome: number | null;
  ownTargets: PlanTargets | null;
}): Plan | undefined {
  // A small refund on the 1st shouldn't shrink the plan until the salary arrives.
  const income = Math.max(totals.received, usualIncome ?? 0);
  if (income === 0) return undefined;

  const plan = ownTargets ?? getSuggestedTargets(income);
  const spentByCategory = getSpentByCategory(transactions);

  function getSpent(isIncluded: (category: Category) => boolean) {
    return categories
      .filter(isIncluded)
      .reduce((sum, { id }) => sum + (spentByCategory.get(id) ?? 0), 0);
  }

  function getTarget(name: TargetName): PlanLine {
    const { bills, needs, wants } = totals.byType;
    const target = getTargetInPaise(plan, name, income);
    let actual;
    if (name === "needs") actual = bills + needs;
    else if (name === "wants") actual = wants;
    else actual = getSpent((category) => getTargetName(category) === name);
    return {
      label: targets[name].label,
      target,
      actual,
      left: target - actual,
      isOver: !targets[name].isSaving && actual > target,
    };
  }

  const lines = Object.fromEntries(
    targetNames.map((name) => [name, getTarget(name)]),
  ) as Plan["targets"];

  const shares = getShares(income);

  function getPart(name: PartName): PlanLine {
    const target = Math.round(
      (lines.needs.target * shares.needs[name]) / getNeedsShare(shares),
    );
    const actual = getSpent(
      (category) =>
        getTargetName(category) === "needs" && getPartName(category) === name,
    );
    let isOver = actual > target;
    if (name === "housing")
      isOver &&= actual * 100 > income * highHousingPercent;
    // Health and family costs are nothing to warn about.
    if (name === "other") isOver = false;
    return {
      label: parts[name].label,
      target,
      actual,
      left: target - actual,
      isOver,
    };
  }

  return {
    income,
    isFromIncome: totals.received >= income,
    isCustom: ownTargets !== null,
    targets: lines,
    parts: Object.fromEntries(
      partNames.map((name) => [name, getPart(name)]),
    ) as Plan["parts"],
  };
}

// Limits to start with, in whole hundreds of rupees.
export function getSuggestedLimits({ parts, targets }: Plan) {
  const wants = targets.wants.target;
  const amounts = {
    rent: parts.housing.target,
    groceries: (parts.food.target * 2) / 3,
    food: parts.food.target / 3,
    transport: parts.transport.target,
    "eating-out": wants * 0.3,
    shopping: wants * 0.3,
    entertainment: wants * 0.1,
    subscriptions: wants * 0.05,
  };
  const hundredRupees = 10_000;
  return Object.entries(amounts)
    .filter(([, amount]) => amount > 0)
    .map(([categoryId, amount]) => ({
      categoryId,
      amountInPaise:
        Math.max(1, Math.round(amount / hundredRupees)) * hundredRupees,
    }));
}

export type Tip = {
  id: string;
  tone: "good" | "warning" | "todo";
  title: string;
  text: string;
  action?: "addSalary" | "addSaving";
};

type TipDetails = {
  plan?: Plan;
  totals: Totals;
  spends: CategorySpend[];
  // Still to be paid this month, so it isn't free to save.
  unpaidBills: number;
  formatAmount: (paise: number) => string;
};

// Advice for the current month, most useful first.
export function getTips({
  plan,
  totals,
  spends,
  unpaidBills,
  formatAmount,
}: TipDetails) {
  const tips: Tip[] = [];
  const { received, left } = totals;

  if (received === 0)
    tips.push({
      id: "salary",
      tone: "todo",
      title: "Add your salary for this month",
      text: "You can choose the day it arrived, even if that was last month.",
      action: "addSalary",
    });
  else if (left < 0)
    tips.push({
      id: "overspent",
      tone: "warning",
      title: `You've gone ${formatAmount(-left)} over your income`,
      text: "Try to spend only on things you really need until your next salary.",
    });

  const getExcess = ({ spent, limit }: CategorySpend) => spent - (limit ?? 0);
  const [overLimit] = spends
    .filter(({ status }) => status === "over")
    .toSorted((a, b) => getExcess(b) - getExcess(a));
  if (overLimit)
    tips.push({
      id: "limit",
      tone: "warning",
      title: `${overLimit.category.name} is ${formatAmount(getExcess(overLimit))} over your limit`,
      text: "Try to hold off on it for the rest of the month.",
    });

  if (!plan) return tips;

  const { wants } = plan.targets;
  if (wants.isOver) {
    const [biggest] = spends
      .filter(({ category, spent }) => category.type === "wants" && spent > 0)
      .toSorted((a, b) => b.spent - a.spent);
    const biggestText = biggest
      ? ` The biggest part is ${biggest.category.name}, ${formatAmount(biggest.spent)}.`
      : "";
    tips.push({
      id: "wants",
      tone: "warning",
      title: "Slow down on wants",
      text: `You're ${formatAmount(-wants.left)} past your ${formatAmount(wants.target)} target.${biggestText}`,
    });
  }

  // More in one place doesn't fill another: investments are not an emergency fund.
  const savings = targetNames
    .filter((name) => targets[name].isSaving)
    .map((name) => plan.targets[name]);
  const missing = savings.filter((line) => line.left > 0);
  const toSave = missing.reduce((sum, line) => sum + line.left, 0);

  if (toSave > 0 && received > 0) {
    const free = left - unpaidBills;
    const step = 50_000;
    const start = Math.floor(free / step) * step;
    const list = missing
      .map((line) => `${line.label} ${formatAmount(line.left)}`)
      .join(", ");

    let advice = "Next month, set it aside as soon as your salary arrives.";
    if (free >= toSave) advice = "You have enough left to do it.";
    else if (start > 0)
      advice = `If that's too much now, ${formatAmount(start)} is a good start.`;

    tips.push({
      id: "save",
      tone: "todo",
      title: `Put away ${formatAmount(toSave)}${totals.saved > 0 ? " more" : ""} this month`,
      text: `${list}. ${advice}`,
      action: start > 0 ? "addSaving" : undefined,
    });
  }

  const [worstPart] = Object.entries(plan.parts)
    .filter(([, line]) => line.isOver)
    .toSorted(([, a], [, b]) => a.left - b.left);
  if (worstPart) {
    const [name, line] = worstPart;
    tips.push(
      name === "housing"
        ? {
            id: name,
            tone: "warning",
            title: `Rent and EMIs take ${Math.round((line.actual / plan.income) * 100)}% of your income`,
            text: "The usual advice is 25% to 30%. Avoid a new loan, and keep it in mind when your rent is due for renewal.",
          }
        : {
            id: name,
            tone: "warning",
            title: `${line.label} went ${formatAmount(-line.left)} past the suggestion`,
            text: `Around ${formatAmount(line.target)} a month is the usual share for your income.`,
          },
    );
  }

  if (toSave === 0 && totals.saved > 0)
    tips.push({
      id: "saved",
      tone: "good",
      title: `Well done, you've put away ${formatAmount(totals.saved)}`,
      text: "You've reached every savings target this month.",
    });

  return tips;
}
