import { createRemoteJWKSet, jwtVerify } from "jose";

const googleKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

// Only the app owner may use the Gemini key. undefined means it's them.
export async function getLoginProblem(request: Request) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return "signIn";
  // The local test login doesn't sign its tokens.
  if (projectId?.startsWith("demo-")) return undefined;

  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    if (payload.email_verified !== true) return "signIn";
    if (!process.env.GEMINI_ALLOWED_UID) return "notSetUp";
    return payload.sub === process.env.GEMINI_ALLOWED_UID
      ? undefined
      : "notOwner";
  } catch {
    return "signIn";
  }
}
