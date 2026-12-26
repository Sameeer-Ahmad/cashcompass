import { ApiError } from "@google/genai";
import { isLoggedIn } from "../server/auth.js";
import { askGemini, isGeminiSetUp } from "../server/gemini.js";
import { questions } from "../server/questions.js";
import {
  readAiResult,
  type AiFeature,
  type AiInputs,
  type AiProblem,
} from "../src/lib/ai.js";

function fail(problem: AiProblem, status: number) {
  return Response.json({ problem }, { status });
}

async function getAnswer<Feature extends AiFeature>(
  feature: Feature,
  input: AiInputs[Feature],
) {
  try {
    const answer = await askGemini(questions[feature](input), input);
    const result = readAiResult(feature, JSON.parse(answer), input);
    return result ? Response.json(result) : fail("badAnswer", 502);
  } catch (error) {
    const status = error instanceof ApiError ? error.status : undefined;
    console.error(`Gemini failed for ${feature}`, status ?? error);
    return status === 429 ? fail("limit", 429) : fail("unavailable", 503);
  }
}

// Insights, budget planner and savings coach all ask here.
export async function POST(request: Request) {
  if (!(await isLoggedIn(request))) return fail("signIn", 401);
  if (!isGeminiSetUp()) return fail("notSetUp", 503);

  const { feature, input } = JSON.parse(await request.text());
  return getAnswer(feature as AiFeature, input);
}
