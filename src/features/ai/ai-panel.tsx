import { Sparkles, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconBadge } from "@/components/ui/icon-badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiState } from "@/features/ai/use-ai-result";
import type { AiProblem } from "@/lib/ai";
import { getTryAgainText } from "@/lib/text";

const problems: Record<AiProblem, { title: string; text?: string }> = {
  limit: {
    title: "The free AI limit is used up for now",
    text: "Try again in a few minutes. If it still doesn't work, try tomorrow.",
  },
  offline: { title: "You're offline" },
  signIn: {
    title: "Your login has expired",
    text: "Log out and log in again, then try once more.",
  },
  notOwner: {
    title: "AI isn't available for this account",
    text: "AI features are currently available only to the app owner.",
  },
  notSetUp: {
    title: "AI isn't set up yet",
    text: "The Gemini key or the allowed account is missing on the server.",
  },
  badAnswer: {
    title: "That answer didn't match your numbers",
    text: "So we didn't show it. Please try again.",
  },
  badRequest: { title: "We couldn't ask Gemini" },
  unavailable: {
    title: "Gemini didn't answer",
    text: "It's often just busy. Try again in a minute.",
  },
};

function isProblem(status: AiState<unknown>["status"]): status is AiProblem {
  return status in problems;
}

function ProblemText({ problem }: { problem: AiProblem }) {
  const { title, text = getTryAgainText() } = problems[problem];
  return (
    <div role="alert">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">
        {text} Nothing was changed, and the figures here still work.
      </p>
    </div>
  );
}

type AiPanelProps = {
  ai: AiState<unknown>;
  title: string;
  description: string;
  buttonLabel: string;
  // Why there isn't enough to go on yet.
  missing?: string;
};

// Everything before there is an answer to show.
export function AiPanel({
  ai: { status, answer, ask },
  title,
  description,
  buttonLabel,
  missing,
}: AiPanelProps) {
  if (missing)
    return (
      <Card className="flex gap-4">
        <IconBadge icon={Sparkles} className="bg-border text-muted" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Not enough to go on yet</h2>
          <p className="mt-1 text-muted">{missing}</p>
        </div>
      </Card>
    );

  if (status === "checking")
    return (
      <output>
        <span className="sr-only">Looking for your last answer</span>
        <Skeleton className="h-44" />
      </output>
    );

  if (status === "running")
    return (
      <Card className="flex flex-col items-center gap-5 py-12 text-center">
        <div aria-hidden className="flex h-16 items-end gap-2">
          {[45, 70, 55, 100, 80].map((height, index) => (
            <span
              key={height}
              className="w-3 origin-bottom rounded-t bg-brand/60 motion-safe:animate-pulse"
              style={{
                height: `${height}%`,
                animationDelay: `${index * 0.15}s`,
              }}
            />
          ))}
        </div>
        <output>
          <span className="block font-semibold">Asking Gemini</span>
          <span className="mt-1 block text-sm text-muted">
            This usually takes a few seconds. You can look around meanwhile.
          </span>
        </output>
      </Card>
    );

  if (isProblem(status))
    return (
      <Card className="flex flex-wrap items-center gap-4">
        <IconBadge
          icon={TriangleAlert}
          className="bg-warning/15 text-warning"
        />
        <div className="min-w-0 flex-1 basis-60">
          <ProblemText problem={status} />
        </div>
        {status !== "notOwner" && (
          <Button variant="secondary" onClick={ask}>
            Try again
          </Button>
        )}
      </Card>
    );

  return (
    <Card className="flex flex-wrap items-center gap-x-6 gap-y-4 border-primary/40">
      <IconBadge icon={Sparkles} className="size-12 bg-brand/15 text-link" />
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1">
          {answer
            ? "Your numbers have changed since the last time, so those suggestions no longer fit."
            : description}
        </p>
        <p className="mt-2 text-sm text-muted">
          Only rounded totals for each category, and how they changed, go to
          Google Gemini. Never names you typed, notes or account details.
        </p>
      </div>
      <Button onClick={ask} className="max-sm:w-full">
        <Sparkles className="size-4" aria-hidden />
        {buttonLabel}
      </Button>
    </Card>
  );
}

const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

// Goes with an answer, and says where it came from.
export function AiNote({
  ai: { status, answer },
  basedOn,
}: {
  ai: AiState<unknown>;
  basedOn: string;
}) {
  if (!answer) return null;

  return (
    <div className="grid gap-3 text-sm text-muted">
      <p>
        <Sparkles className="mr-1.5 inline size-4 text-link" aria-hidden />
        Written by AI on {dateTime.format(answer.writtenAt)}, from {basedOn}. It
        can be wrong.
        {answer.isOld && (
          <strong className="font-semibold text-warning">
            {" "}
            Your numbers have changed since then.
          </strong>
        )}
      </p>
      {isProblem(status) && <ProblemText problem={status} />}
    </div>
  );
}
