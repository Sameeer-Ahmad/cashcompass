import { ApiError } from "@google/genai";
import { getUid } from "../server/auth.js";
import { readRequest } from "../server/check-request.js";
import { askGemini, isGeminiSetUp } from "../server/gemini.js";
import { questions } from "../server/questions.js";
import { countRequest, isUsageSetUp } from "../server/usage.js";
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
  uid: string,
  feature: Feature,
  input: AiInputs[Feature],
) {
  try {
    const reachedLimit = await countRequest(uid);
    if (reachedLimit) return fail(reachedLimit, 429);

    const answer = await askGemini(questions[feature](input), input);
    const result = readAiResult(feature, JSON.parse(answer), input);
    return result ? Response.json(result) : fail("badAnswer", 502);
  } catch (error) {
    const status = error instanceof ApiError ? error.status : undefined;
    console.error(`AI failed for ${feature}`, status ?? error);
    return status === 429 ? fail("limit", 429) : fail("unavailable", 503);
  }
}

// Insights, budget planner and savings coach all ask here.
export async function POST(request: Request) {
  const uid = await getUid(request);
  if (!uid) return fail("signIn", 401);

  const body = readRequest(await request.text());
  if (!body) return fail("badRequest", 400);
  if (!isGeminiSetUp() || !isUsageSetUp()) return fail("notSetUp", 503);
  return getAnswer(uid, body.feature, body.input);
}
