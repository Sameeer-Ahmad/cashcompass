import { Sparkles } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { comparePayments, type Step } from "@/features/ai/insights/month-story";
import { useAmounts } from "@/hooks/use-amounts";
import { categoryTypeNames, categoryTypes } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { formatChange } from "@/lib/money";
import { formatCount } from "@/lib/text";

function getColor({ type, id }: Step) {
  if (id === "total") return "var(--color-foreground)";
  return type ? `var(--color-chart-${type})` : "var(--color-muted)";
}

// Filled means more than before, and an outline means less.
function getBarStyle(step: Step): CSSProperties {
  const color = getColor(step);
  return step.difference < 0
    ? { border: `3px solid ${color}` }
    : { backgroundColor: color };
}

type WaterfallProps = {
  steps: Step[];
  // What the AI wrote about it.
  explanation?: string;
};

export function Waterfall({ steps, explanation }: WaterfallProps) {
  const { isHidden, formatAmount } = useAmounts();
  const total = steps[steps.length - 1];
  const biggest = steps
    .slice(0, -1)
    .reduce((a, b) =>
      Math.abs(b.difference) > Math.abs(a.difference) ? b : a,
    );
  const [pickedId, setPickedId] = useState(biggest.id);
  const picked = steps.find(({ id }) => id === pickedId) ?? biggest;

  const ends = steps.flatMap(({ from, to }) => [from, to]);
  const lowest = Math.min(0, ...ends);
  const height = Math.max(0, ...ends) - lowest || 1;
  const toPart = (paise: number) => ((paise - lowest) / height) * 100;
  const getSigned = (paise: number) =>
    (paise > 0 ? "+" : "") + formatAmount(paise);
  const usedTypes = categoryTypeNames.filter((type) =>
    steps.some((step) => step.type === type),
  );

  function getButtonProps(step: Step) {
    return {
      type: "button" as const,
      "aria-pressed": step.id === picked.id,
      "aria-label": `${step.name}, ${isHidden ? "hidden amount" : getSigned(step.difference)}`,
      onClick: () => setPickedId(step.id),
    };
  }

  return (
    <Card className="@container tabular-nums">
      <SectionTitle>What changed and why?</SectionTitle>
      <p className="-mt-3 font-semibold">
        {total.difference === 0 ? (
          "You spent the same as before."
        ) : (
          <>
            You spent <Amount paise={Math.abs(total.difference)} />{" "}
            {total.difference > 0 ? "more" : "less"} than before.
          </>
        )}
      </p>
      {explanation && (
        <p className="mt-1 max-w-prose wrap-anywhere">
          <Sparkles className="mr-1.5 inline size-4 text-link" aria-hidden />
          {explanation}
        </p>
      )}
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-2 text-sm text-muted">
        <p>Pick one to see why.</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {usedTypes.map((type) => (
            <li key={type} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  "size-2.5 rounded-xs",
                  categoryTypes[type].dotClass,
                )}
              />
              {categoryTypes[type].label}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2.5 rounded-xs border-2 border-muted"
            />
            Spent less
          </li>
        </ul>
      </div>

      <div className="mt-6 hidden auto-cols-fr grid-flow-col @2xl:grid">
        {steps.map((step) => (
          <button
            key={step.id}
            {...getButtonProps(step)}
            className="group min-w-0 cursor-pointer rounded-xl px-1 pt-8 pb-2 transition-colors hover:bg-foreground/5 aria-pressed:bg-foreground/5"
          >
            <span className="relative block h-56">
              <span
                className="absolute inset-x-[-0.25rem] border-t border-border-strong"
                style={{ bottom: `${toPart(0)}%` }}
              />
              <span
                className="absolute inset-x-0 mx-auto block w-full max-w-10 origin-bottom animate-grow-up rounded-md"
                style={{
                  ...getBarStyle(step),
                  bottom: `${toPart(Math.min(step.from, step.to))}%`,
                  height: `max(4px, ${(Math.abs(step.difference) / height) * 100}%)`,
                }}
              />
              {!isHidden && (
                <span
                  className="absolute inset-x-[-0.25rem] pb-1 text-center text-xs font-semibold whitespace-nowrap"
                  style={{
                    bottom: `${toPart(Math.max(step.from, step.to))}%`,
                  }}
                >
                  {getSigned(step.difference)}
                </span>
              )}
            </span>
            <span className="mt-2 line-clamp-2 h-8 text-center text-xs text-muted group-aria-pressed:font-semibold group-aria-pressed:text-foreground">
              {step.name}
            </span>
          </button>
        ))}
      </div>

      <div className="-mx-2 mt-4 grid @2xl:hidden">
        {steps.map((step) => (
          <button
            key={step.id}
            {...getButtonProps(step)}
            className="grid min-h-11 cursor-pointer grid-cols-[6.5rem_1fr_auto] items-center gap-3 rounded-lg px-2 text-left text-sm aria-pressed:bg-foreground/5 aria-pressed:font-semibold"
          >
            <span className="line-clamp-2">{step.name}</span>
            <span className="relative h-4">
              <span
                className="absolute inset-y-0 rounded-sm"
                style={{
                  ...getBarStyle(step),
                  left: `${toPart(Math.min(step.from, step.to))}%`,
                  width: `max(4px, ${(Math.abs(step.difference) / height) * 100}%)`,
                }}
              />
            </span>
            <span className="font-semibold">
              {!isHidden && getSigned(step.difference)}
            </span>
          </button>
        ))}
      </div>

      <StepDetails step={picked} />
    </Card>
  );
}

function StepDetails({ step }: { step: Step }) {
  const { name, now, before, difference, payments } = step;
  const most = Math.max(now, before, 1);
  const rows = [
    { label: "Before", paise: before, className: "bg-hero-foreground/40" },
    { label: "Now", paise: now, className: "bg-hero-accent" },
  ];

  return (
    <div
      aria-live="polite"
      className="mt-5 grid items-center gap-x-8 gap-y-4 rounded-2xl bg-hero p-5 text-hero-foreground @2xl:grid-cols-[1fr_1.4fr]"
    >
      <div className="min-w-0">
        <p className="wrap-anywhere text-hero-muted">{name}</p>
        <p className="text-2xl font-bold tracking-tight">
          <Amount paise={Math.abs(difference)} />{" "}
          {difference < 0 ? "less" : "more"}
        </p>
        {before > 0 && now > 0 && (
          <p className="text-sm text-hero-muted">{formatChange(now, before)}</p>
        )}
        {payments && (
          <p className="mt-2 text-sm">
            <Reason {...payments} />
          </p>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
        {rows.map(({ label, paise, className }) => (
          <div key={label} className="col-span-3 grid grid-cols-subgrid">
            <dt className="text-hero-muted">{label}</dt>
            <dd aria-hidden className="self-center">
              <span
                className={cn(
                  "block h-3 min-w-0.5 rounded-r transition-[width] duration-500",
                  className,
                )}
                style={{ width: `${(Math.max(0, paise) / most) * 100}%` }}
              />
            </dd>
            <dd className="text-right font-semibold">
              <Amount paise={paise} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Reason({ now, before }: NonNullable<Step["payments"]>) {
  if (now.count === 0)
    return `No payments now, against ${before.count} before.`;
  if (before.count === 0)
    return `${formatCount(now.count, "payment")}, and none before.`;
  if (now.count === before.count && now.paise === before.paise)
    return "You paid the same. Refunds made the difference.";
  if (now.count === 1 && before.count === 1)
    return `1 payment each time, and this one cost ${now.paise > before.paise ? "more" : "less"}.`;

  const { eachNow, eachBefore, eachCost } = comparePayments(now, before);
  return (
    <>
      {formatCount(now.count, "payment")},{" "}
      {now.count === before.count
        ? "as many as before"
        : `against ${before.count} before`}
      . Each cost about <Amount paise={toWholeRupees(eachNow)} />,{" "}
      {eachCost === "same" ? (
        "much the same as before."
      ) : (
        <>
          against <Amount paise={toWholeRupees(eachBefore)} /> before.
        </>
      )}
    </>
  );
}

function toWholeRupees(paise: number) {
  return Math.round(paise / 100) * 100;
}
