import type { ReactNode } from "react";
import {
  EmptyMonth,
  TransactionsError,
} from "@/components/transactions/month-messages";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { AiNote, AiPanel, AiWarning } from "@/features/ai/ai-panel";
import type { MonthStory } from "@/features/ai/insights/month-story";
import { NextSteps } from "@/features/ai/insights/next-steps";
import { Observations } from "@/features/ai/insights/observations";
import { Waterfall } from "@/features/ai/insights/waterfall";
import { useGuide, type Guide } from "@/features/ai/use-guide";
import { useMonth } from "@/hooks/use-month";
import { formatMonth, formatShortDate } from "@/lib/dates";
import { formatChange, formatPercent } from "@/lib/money";
import { formatCount } from "@/lib/text";

function InsightsPage() {
  const { month } = useMonth();
  const { hasError, story, ai, answer } = useGuide().insights;

  if (hasError) return <TransactionsError />;
  if (!story)
    return (
      <output>
        <span className="sr-only">Loading your month</span>
        <Skeleton className="h-96" />
      </output>
    );
  if (story.transactionCount === 0) return <EmptyMonth />;
  return (
    <Story key={month} story={story} month={month} ai={ai} answer={answer} />
  );
}

function getSavingsRate({ saved, received }: MonthStory["totals"]) {
  return received > 0 ? formatPercent(Math.max(0, saved), received) : "–";
}

type StoryProps = { story: MonthStory; month: string } & Pick<
  Guide["insights"],
  "ai" | "answer"
>;

function Story({ story, month, ai, answer }: StoryProps) {
  const { totals, totalsBefore, steps, transactionCount } = story;
  const { monthSearch } = useMonth();
  const beforeLabel = story.comparedUntil
    ? `1 to ${formatShortDate(story.comparedUntil)}`
    : formatMonth(story.previous.from);

  const basedOn = formatCount(transactionCount, "transaction");

  return (
    <>
      <Card className="tabular-nums">
        <h2 className="text-sm text-muted">
          <span className="font-semibold text-foreground">
            {formatMonth(month)}
          </span>
          {totalsBefore && `, compared with ${beforeLabel}`}
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
          {(["received", "spent", "saved"] as const).map((name) => (
            <Figure
              key={name}
              label={name}
              note={
                totalsBefore && formatChange(totals[name], totalsBefore[name])
              }
            >
              <Amount paise={totals[name]} />
            </Figure>
          ))}
          <Figure
            label="Savings rate"
            note={totalsBefore && `${getSavingsRate(totalsBefore)} before`}
          >
            {getSavingsRate(totals)}
          </Figure>
        </dl>
      </Card>

      {answer ? (
        <AiWarning ai={ai} />
      ) : (
        <AiPanel
          ai={ai}
          title={`See what changed in ${formatMonth(month)}`}
          description="Find out why your spending changed, what is going well, and what to do next."
          buttonLabel="Explain my month"
          missing={story.missing}
        />
      )}

      {steps.length > 1 ? (
        <Waterfall steps={steps} explanation={answer?.result.change} />
      ) : (
        <Card>
          <SectionTitle>What changed and why?</SectionTitle>
          <p className="text-muted">
            {totalsBefore
              ? "You spent the same as before."
              : `There's nothing in ${beforeLabel} to compare with yet.`}
          </p>
        </Card>
      )}

      {answer && (
        <>
          <Observations
            observations={answer.result.observations}
            story={story}
          />
          <NextSteps steps={answer.result.nextSteps} />
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-6 text-sm text-muted">
        {answer ? (
          <AiNote ai={ai} basedOn={basedOn} />
        ) : (
          <p>Based on {basedOn}.</p>
        )}
        <TextLink to={`/reports${monthSearch}`}>
          See all the details in Reports
        </TextLink>
      </div>
    </>
  );
}

function Figure({
  label,
  note,
  children,
}: {
  label: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted first-letter:uppercase">{label}</dt>
      <dd className="text-xl font-bold tracking-tight proportional-nums">
        {children}
      </dd>
      {note && <dd className="text-sm text-muted">{note}</dd>}
    </div>
  );
}

export { InsightsPage as Component };
