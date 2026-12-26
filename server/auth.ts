import { createRemoteJWKSet, jwtVerify } from "jose";

const googleKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

// Without this, anyone who finds the address could use the Gemini key.
export async function isLoggedIn(request: Request) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return false;
  // The local test login doesn't sign its tokens.
  if (projectId?.startsWith("demo-")) return true;

  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    return payload.email_verified === true;
  } catch {
    return false;
  }
}
