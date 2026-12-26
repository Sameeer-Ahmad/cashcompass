import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const defaultModel = "gemini-3.5-flash-lite";

type Question = {
  instructions: string;
  schema: object;
  maxOutputTokens: number;
};

export function isGeminiSetUp() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function askGemini(
  { instructions, schema, maxOutputTokens }: Question,
  input: object,
) {
  const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    // One request each time, so a failed one never uses up more of the limit.
    httpOptions: { timeout: 25_000, retryOptions: { attempts: 1 } },
  });
  const response = await client.models.generateContent({
    model: process.env.GEMINI_MODEL || defaultModel,
    contents: JSON.stringify(input),
    config: {
      systemInstruction: instructions,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
    },
  });
  return response.text ?? "";
}
