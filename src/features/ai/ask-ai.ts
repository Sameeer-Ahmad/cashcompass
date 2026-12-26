import type { User } from "firebase/auth";
import type { AiFeature, AiInputs, AiProblem, AiResults } from "@/lib/ai";

const maxWaitMs = 40_000;

export class AiError extends Error {
  problem: AiProblem;

  constructor(problem: AiProblem) {
    super(problem);
    this.problem = problem;
  }
}

export async function askAi<Feature extends AiFeature>(
  user: User,
  feature: Feature,
  input: AiInputs[Feature],
) {
  if (!navigator.onLine) throw new AiError("offline");
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: {
      authorization: `Bearer ${await user.getIdToken()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ feature, input }),
    signal: AbortSignal.timeout(maxWaitMs),
  });
  const body = await response.json();
  if (!response.ok) throw new AiError(body.problem ?? "unavailable");
  return body as AiResults[Feature];
}
