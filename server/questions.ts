import {
  getInsightTopics,
  maxAnswers,
  maxNextSteps,
  nextStepPages,
  type AiFeature,
  type AiInputs,
} from "../src/lib/ai.js";

const rules = `You help someone in India understand their own money.
The app already worked out every figure. Amounts are in rupees.
Rules:
- Never write a digit, an amount, a percentage or a date. The app shows the figures next to your words.
- Use short, everyday English and speak to them as "you". Be kind and specific, never strict.
- Only say what the figures show. Don't guess reasons, and don't give investment, tax or loan advice.
- Each category has only an "id", such as "eating-out". Write it as normal words. An id of random letters, or one that starts with "own-", is a category they named themselves: never write that id, say "this category".`;

function getObject(fields: Record<string, object>) {
  return {
    type: "object",
    properties: fields,
    required: Object.keys(fields),
  };
}

function getList(fields: Record<string, object>) {
  return { type: "array", items: getObject(fields) };
}

const text = { type: "string" };

export const questions: {
  [Feature in AiFeature]: (input: AiInputs[Feature]) => {
    instructions: string;
    schema: object;
    maxOutputTokens: number;
  };
} = {
  insights: (input) => ({
    instructions: `${rules}
Task: explain this month to them. They already see the figures, so say what they mean instead of reading them out.
- "now" is this month and "before" is the same days of the month before. "howOften" says if they paid more or less often than before, and "eachCost" says if each payment cost more or less. "savingsRates" is the share of income put away each month, oldest first.
- Never write a number as a word either, such as "two", "half" or "double".
- "change": one or two short sentences on why their spending went up or down. Name the categories that made the biggest difference, and say why with "howOften" and "eachCost". Don't mention one that is "same". Call a category they named themselves "one of your own categories" here. Leave it empty when "before" is null.
- "observations": write at least 3 and at most ${maxAnswers}, about what matters most to them. Include something "good" that is going well and something that needs "attention", when the figures show both. Skip what is obvious, such as that they received money or paid their rent. "topic" says which figure it is about. Use each topic once.
- "nextSteps": write 2 or ${maxNextSteps} practical things to do next, the most useful one first. Each must follow from the figures and name the category or habit it is about. "page" is where they can do it: "budget" sets monthly limits, "coach" finds small ways to save, "goals" has their savings goals, "bills" has their monthly bills. Use each page once.
- "title": at most 8 words. "text": one or two short sentences on what it means for them, or on what to do.`,
    schema: getObject({
      change: text,
      observations: getList({
        topic: { type: "string", enum: getInsightTopics(input) },
        tone: { type: "string", enum: ["good", "attention"] },
        title: text,
        text,
      }),
      nextSteps: getList({
        page: { type: "string", enum: nextStepPages },
        title: text,
        text,
      }),
    }),
    maxOutputTokens: 1200,
  }),

  budget: ({ categories }) => ({
    instructions: `${rules}
Task: suggest a monthly limit they can really keep, for each category.
- "amount" must be one of that category's "choices".
- "income", "bills" and "savings" are for a month. The limits, bills and savings together should fit in the income.
- Keep needs comfortable. Only cut wants, and only when money is tight or what they spend goes up and down a lot. Don't cut everything.
- "pastMonths" is what they spent in the last months, oldest first.
- "reason": one short sentence on why this limit suits them. For example, it fits what they usually spend, leaves room for a busier month, or helps them spend a little less. Don't retell what they spent each month.`,
    schema: getObject({
      suggestions: getList({
        id: { type: "string", enum: categories.map(({ id }) => id) },
        amount: { type: "integer" },
        reason: text,
      }),
    }),
    maxOutputTokens: 1000,
  }),

  coach: ({ ideas }) => ({
    instructions: `${rules}
Task: pick the 3 to ${maxAnswers} best ways for them to save more each month, or fewer when there are fewer "ideas".
- "amount" is what they save in a month. It must be one of that idea's "choices".
- Prefer small changes they can keep. Go for more only when a goal would be late.
- An idea of type "needs" is only about going back to their usual spending. Say so.
- For type "subscriptions", each choice is the price of one of them. Suggest stopping the one they use least.
- An idea of type "left" is money that is usually left at the end of the month.
- "title": what to do, at most 8 words. "text": one practical tip in one or two short sentences.
- Use each idea once.`,
    schema: getObject({
      suggestions: getList({
        id: { type: "string", enum: ideas.map(({ id }) => id) },
        amount: { type: "integer" },
        title: text,
        text,
      }),
    }),
    maxOutputTokens: 800,
  }),
};
