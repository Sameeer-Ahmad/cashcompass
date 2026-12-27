import { CircleCheck, TriangleAlert } from "lucide-react";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { IconBadge } from "@/components/ui/icon-badge";
import { SectionTitle } from "@/components/ui/section-title";
import { getAiId } from "@/features/ai/category-id";
import type { MonthStory } from "@/features/ai/insights/month-story";
import type { AiResults } from "@/lib/ai";

const tones = {
  good: {
    label: "Going well",
    icon: CircleCheck,
    className: "bg-success/15 text-success",
  },
  attention: {
    label: "Worth a look",
    icon: TriangleAlert,
    className: "bg-warning/15 text-warning",
  },
};

type ObservationsProps = {
  observations: AiResults["insights"]["observations"];
  story: MonthStory;
};

export function Observations({ observations, story }: ObservationsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:auto-cols-fr lg:grid-flow-col">
      {(["good", "attention"] as const).map((tone) => {
        const { label, icon, className } = tones[tone];
        const list = observations.filter((item) => item.tone === tone);
        if (list.length === 0) return null;
        return (
          <Card key={tone}>
            <SectionTitle>{label}</SectionTitle>
            <ul className="grid gap-5">
              {list.map(({ topic, title, text }) => (
                <li key={topic} className="flex gap-3">
                  <IconBadge icon={icon} className={className} />
                  <div className="min-w-0 wrap-anywhere">
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-0.5 text-muted">{text}</p>
                    <p className="mt-1 text-sm font-medium tabular-nums">
                      <TopicFigures topic={topic} story={story} />
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

// The real figures behind what the AI wrote, from the app itself.
function TopicFigures({ topic, story }: { topic: string; story: MonthStory }) {
  const { totals, totalsBefore, savingsRates, averageDay } = story;

  if (topic === "savingsRate")
    return savingsRates.map(({ percent }) => `${percent}%`).join(" → ");
  if (topic === "weekend")
    return averageDay ? (
      <>
        <Amount paise={averageDay.weekend} /> on a weekend day,{" "}
        <Amount paise={averageDay.weekday} /> on a weekday
      </>
    ) : null;

  const isTotal =
    topic === "received" || topic === "spent" || topic === "saved";
  const spend = story.categorySpends.find(
    ({ category }) => getAiId(category) === topic,
  );
  const now = isTotal ? totals[topic] : spend?.now;
  const before = isTotal ? totalsBefore?.[topic] : spend?.before;
  if (now === undefined) return null;

  return (
    <>
      {spend && `${spend.category.name}: `}
      <Amount paise={now} />
      {totalsBefore && before !== undefined && (
        <>
          {" "}
          now, <Amount paise={before} /> before
        </>
      )}
    </>
  );
}
