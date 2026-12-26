import { ApiError } from "@google/genai";
import { getLoginProblem } from "../server/auth.js";
import { readRequest } from "../server/check-request.js";
import { askGemini, isGeminiSetUp } from "../server/gemini.js";
import { questions } from "../server/questions.js";
import { readAiResult, type AiFeature, type AiInputs } from "../src/lib/ai.js";

const statuses = {
  signIn: 401,
  notOwner: 403,
  badRequest: 400,
  limit: 429,
  notSetUp: 503,
  badAnswer: 502,
  unavailable: 503,
};

function fail(problem: keyof typeof statuses) {
  return Response.json({ problem }, { status: statuses[problem] });
}

async function getAnswer<Feature extends AiFeature>(
  feature: Feature,
  input: AiInputs[Feature],
) {
  try {
    const answer = await askGemini(questions[feature](input), input);
    const result = readAiResult(feature, JSON.parse(answer), input);
    return result ? Response.json(result) : fail("badAnswer");
  } catch (error) {
    const status = error instanceof ApiError ? error.status : undefined;
    console.error(`Gemini failed for ${feature}`, status ?? error);
    return fail(status === 429 ? "limit" : "unavailable");
  }
}

// Insights, budget planner and savings coach all ask here.
export async function POST(request: Request) {
  const loginProblem = await getLoginProblem(request);
  if (loginProblem) return fail(loginProblem);

  const body = readRequest(await request.text());
  if (!body) return fail("badRequest");
  if (!isGeminiSetUp()) return fail("notSetUp");
  return getAnswer(body.feature, body.input);
}
