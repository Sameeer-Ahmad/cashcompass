import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { getNewLimit, type Idea } from "@/features/ai/coach/coach-plan";
import { Switch } from "@/features/ai/switch";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/text";

type IdeaCardProps = {
  idea: Idea;
  title: string;
  text: string;
  // What it could save in a month.
  saving: number;
  isOn: boolean;
  onSwitch: (isOn: boolean) => void;
};

export function IdeaCard({
  idea,
  title,
  text,
  saving,
  isOn,
  onSwitch,
}: IdeaCardProps) {
  const { category, now } = idea;
  const newLimit = getNewLimit(idea, saving);
  const limit = category?.monthlyLimitInPaise ?? null;
  const isSet = newLimit !== undefined && limit !== null && limit <= newLimit;

  return (
    <li
      className={cn(
        "flex animate-rise flex-col gap-3 rounded-2xl border bg-card p-4 tabular-nums shadow-xs transition-colors md:p-5",
        isOn ? "border-primary" : "border-border",
      )}
    >
      <div className="flex items-center gap-3">
        <CategoryBadge
          name={category?.icon ?? "piggy-bank"}
          type={category?.type ?? "savings"}
        />
        <p className="min-w-0 wrap-anywhere text-sm font-medium text-muted">
          {category?.name ?? "Money left over"}
        </p>
      </div>
      <div>
        <h3 className="wrap-anywhere font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      <div className="mt-auto">
        <div aria-hidden className="flex h-2.5 overflow-hidden rounded-full">
          <span className="flex-1 bg-brand/25" />
          <span
            className={cn("transition-colors", isOn ? "bg-brand" : "bg-border")}
            style={{ width: `${Math.min(100, (saving / now) * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-sm">
          <IdeaFigures idea={idea} />
        </p>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p>
          <span className="text-2xl font-bold tracking-tight">
            <Amount paise={saving} />
          </span>{" "}
          <span className="text-sm text-muted">
            could stay with you a month
          </span>
        </p>
        <p className="text-sm text-muted">
          <Amount paise={saving * 12} /> in a year
        </p>
      </div>
      <Switch checked={isOn} onChange={onSwitch}>
        <span>
          I'll do this
          {isSet && (
            <span className="block text-xs font-normal text-success">
              Your limit already matches it
            </span>
          )}
        </span>
      </Switch>
    </li>
  );
}

// The real figures behind the idea, from the app itself.
function IdeaFigures({
  idea: { type, now, usual, payments = 0 },
}: {
  idea: Idea;
}) {
  if (type === "left")
    return (
      <>
        About <Amount paise={now} /> is usually left at the end of a month.
      </>
    );
  if (type === "subscriptions")
    return (
      <>
        {formatCount(payments, "subscription payment")} last month, for{" "}
        <Amount paise={now} />.
      </>
    );
  if (type === "needs")
    return (
      <>
        <Amount paise={now} /> last month, and usually <Amount paise={usual} />.
      </>
    );
  return (
    <>
      You usually spend <Amount paise={usual} /> a month.
    </>
  );
}
