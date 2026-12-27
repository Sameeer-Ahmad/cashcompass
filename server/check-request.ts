import { maxCategories, type AiFeature, type AiInputs } from "../src/lib/ai.js";

const maxLength = 10_000;

type Check = (value: unknown) => boolean;

const isBoolean: Check = (value) => typeof value === "boolean";

const isAmount: Check = (value) =>
  Number.isInteger(value) && Math.abs(value as number) <= 10_000_000_000;

// A category id. It has no spaces, so a sentence doesn't fit in it.
const isId: Check = (value) =>
  typeof value === "string" && /^[\w-]{1,20}$/.test(value);

function isOneOf(...options: string[]): Check {
  return (value) => options.includes(value as string);
}

function isNullOr(check: Check): Check {
  return (value) => value === null || check(value);
}

function isListOf(isItem: Check, min: number, max = Infinity): Check {
  return (value) =>
    Array.isArray(value) &&
    value.length >= min &&
    value.length <= max &&
    value.every(isItem);
}

function hasOnly(fields: Record<string, Check>): Check {
  return (value) =>
    typeof value === "object" &&
    value !== null &&
    Object.keys(value).length === Object.keys(fields).length &&
    Object.entries(fields).every(
      ([name, check]) =>
        Object.hasOwn(value, name) &&
        check((value as Record<string, unknown>)[name]),
    );
}

const isMonth = hasOnly({
  received: isAmount,
  spent: isAmount,
  saved: isAmount,
});
const isChange = isOneOf("more", "less", "same");
const isChoices = isListOf(isAmount, 1, 4);

const inputFields: {
  [Feature in AiFeature]: Record<keyof AiInputs[Feature], Check>;
} = {
  insights: {
    isMonthOver: isBoolean,
    now: isMonth,
    before: isNullOr(isMonth),
    savingsRates: isListOf(isAmount, 0, 6),
    averageDay: isNullOr(hasOnly({ weekday: isAmount, weekend: isAmount })),
    categories: isListOf(
      hasOnly({
        id: isId,
        type: isOneOf("bills", "needs", "wants"),
        now: isAmount,
        before: isAmount,
        howOften: isChange,
        eachCost: isChange,
      }),
      0,
      maxCategories,
    ),
  },
  budget: {
    income: isAmount,
    bills: isAmount,
    savings: isAmount,
    categories: isListOf(
      hasOnly({
        id: isId,
        type: isOneOf("needs", "wants"),
        pastMonths: isListOf(isAmount, 1, 3),
        choices: isChoices,
      }),
      1,
      maxCategories,
    ),
  },
  coach: {
    goals: isListOf(
      hasOnly({
        stillNeeded: isAmount,
        monthsLeft: isAmount,
        perMonthNow: isAmount,
      }),
      1,
    ),
    ideas: isListOf(
      hasOnly({
        id: isId,
        type: isOneOf("needs", "wants", "subscriptions", "left"),
        usual: isAmount,
        choices: isChoices,
      }),
      1,
      maxCategories,
    ),
  },
};

type AiRequest = {
  [Feature in AiFeature]: { feature: Feature; input: AiInputs[Feature] };
}[AiFeature];

// undefined when it isn't exactly what the app sends.
export function readRequest(text: string) {
  if (text.length > maxLength) return undefined;
  try {
    const body: unknown = JSON.parse(text);
    const isValid = Object.entries(inputFields).some(([feature, fields]) =>
      hasOnly({ feature: isOneOf(feature), input: hasOnly(fields) })(body),
    );
    return isValid ? (body as AiRequest) : undefined;
  } catch {
    return undefined;
  }
}
