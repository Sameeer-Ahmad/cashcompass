// Shared by the app and the server, so it can't import from either of them.
// Amounts are in whole rupees. Nothing a person typed is in here, not even the
// name of a category. Only its id, which is a word for the ones we add, such as
// "eating-out", and has no meaning for the ones they named.

export type AiFeature = "insights" | "budget" | "coach";

export type Change = "more" | "less" | "same";

type MonthFigures = { received: number; spent: number; saved: number };

export type AiInputs = {
  insights: {
    isMonthOver: boolean;
    now: MonthFigures;
    // The same days of the month before.
    before: MonthFigures | null;
    // In percent, oldest month first.
    savingsRates: number[];
    // Spent on an average day, without bills.
    averageDay: { weekday: number; weekend: number } | null;
    categories: {
      id: string;
      type: string;
      now: number;
      before: number;
      // Worked out by the app, so the AI never has to calculate it.
      howOften: Change;
      eachCost: Change;
    }[];
  };
  budget: {
    income: number;
    bills: number;
    savings: number;
    categories: {
      id: string;
      type: string;
      pastMonths: number[];
      choices: number[];
    }[];
  };
  coach: {
    goals: { stillNeeded: number; monthsLeft: number; perMonthNow: number }[];
    ideas: {
      id: string;
      type: string;
      usual: number;
      choices: number[];
    }[];
  };
};

// Where a next step can be done.
export const nextStepPages = ["budget", "coach", "goals", "bills"] as const;

export type NextStepPage = (typeof nextStepPages)[number];

export type AiResults = {
  insights: {
    // Why the spending changed. Empty when there is nothing to compare with.
    change: string;
    observations: {
      topic: string;
      tone: "good" | "attention";
      title: string;
      text: string;
    }[];
    nextSteps: { page: NextStepPage; title: string; text: string }[];
  };
  budget: { suggestions: { id: string; amount: number; reason: string }[] };
  coach: {
    suggestions: { id: string; amount: number; title: string; text: string }[];
  };
};

export type AiProblem =
  | "signIn"
  | "badRequest"
  | "limit"
  | "dailyLimit"
  | "sharedLimit"
  | "notSetUp"
  | "badAnswer"
  | "unavailable"
  | "offline";

// Raise this when the prompts change, so saved answers count as old.
export const promptVersion = 3;

export const maxCategories = 12;
export const maxRequestsPerDay = 10;
export const maxAnswers = 5;
export const maxNextSteps = 3;

export function getInsightTopics(input: AiInputs["insights"]) {
  return [
    "received",
    "spent",
    "saved",
    ...(input.savingsRates.length > 1 ? ["savingsRate"] : []),
    ...(input.averageDay ? ["weekend"] : []),
    ...input.categories.map(({ id }) => id),
  ];
}

// The app writes every number itself, so a wrong one can't come from the AI.
function hasNumber(...texts: string[]) {
  return texts.some((text) => /\p{N}/u.test(text));
}

function keepFirstOfEach<Item>(items: Item[], getId: (item: Item) => string) {
  const ids = items.map(getId);
  return items.filter((item, index) => ids.indexOf(getId(item)) === index);
}

function hasChoice(
  options: { id: string; choices: number[] }[],
  { id, amount }: { id: string; amount: number },
) {
  return options.some(
    (option) => option.id === id && option.choices.includes(amount),
  );
}

const resultReaders: {
  [Feature in AiFeature]: (
    answer: AiResults[Feature],
    input: AiInputs[Feature],
  ) => AiResults[Feature] | undefined;
} = {
  // Answers saved before these two existed don't have them.
  insights({ change = "", observations, nextSteps = [] }, input) {
    const topics = getInsightTopics(input);
    const goodObservations = observations.filter(
      ({ topic, title, text }) =>
        topics.includes(topic) && !hasNumber(title, text),
    );
    const goodSteps = nextSteps.filter(
      ({ page, title, text }) =>
        nextStepPages.includes(page) && !hasNumber(title, text),
    );
    if (goodObservations.length === 0) return undefined;
    return {
      change: input.before && !hasNumber(change) ? change : "",
      observations: keepFirstOfEach(
        goodObservations,
        ({ topic }) => topic,
      ).slice(0, maxAnswers),
      nextSteps: keepFirstOfEach(goodSteps, ({ page }) => page).slice(
        0,
        maxNextSteps,
      ),
    };
  },

  budget(answer, input) {
    const suggestions = answer.suggestions.filter(
      (suggestion) =>
        hasChoice(input.categories, suggestion) &&
        !hasNumber(suggestion.reason),
    );
    if (suggestions.length === 0) return undefined;
    return { suggestions: keepFirstOfEach(suggestions, ({ id }) => id) };
  },

  coach(answer, input) {
    const suggestions = answer.suggestions.filter(
      (suggestion) =>
        hasChoice(input.ideas, suggestion) &&
        !hasNumber(suggestion.title, suggestion.text),
    );
    if (suggestions.length === 0) return undefined;
    return {
      suggestions: keepFirstOfEach(suggestions, ({ id }) => id).slice(
        0,
        maxAnswers,
      ),
    };
  },
};

// Leaves out every part that doesn't match the figures.
export function readAiResult<Feature extends AiFeature>(
  feature: Feature,
  answer: AiResults[Feature],
  input: AiInputs[Feature],
) {
  return resultReaders[feature](answer, input);
}
