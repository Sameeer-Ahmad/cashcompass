import { sendEmailVerification, type User } from "firebase/auth";

// Kept in the navigation state, so refreshing the page doesn't skip the wait.
export type VerifyEmailState = { sentAt?: number; sendFailed?: boolean };

const secondsBetweenEmails = 60;

export async function sendVerificationEmail(
  user: User,
): Promise<VerifyEmailState> {
  await sendEmailVerification(user, {
    url: `${window.location.origin}/verify-email`,
  });
  return { sentAt: Date.now(), sendFailed: false };
}

export function getSecondsToWait({ sentAt = 0 }: VerifyEmailState) {
  const secondsSinceSent = (Date.now() - sentAt) / 1000;
  return Math.max(0, Math.ceil(secondsBetweenEmails - secondsSinceSent));
}
