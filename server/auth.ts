import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";

const googleKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

async function readToken(token: string) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  // The local test login doesn't sign its tokens.
  if (projectId?.startsWith("demo-")) return decodeJwt(token);

  const { payload } = await jwtVerify(token, googleKeys, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  return payload;
}

export async function getUid(request: Request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return undefined;

  try {
    const { sub, email_verified } = await readToken(token);
    return email_verified === true ? sub : undefined;
  } catch {
    return undefined;
  }
}
