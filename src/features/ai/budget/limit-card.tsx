import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import type { BudgetRow } from "@/features/ai/budget/budget-plan";
import { Switch } from "@/features/ai/switch";
import { useAmounts } from "@/hooks/use-amounts";
import { cn } from "@/lib/cn";
import { formatShortMonth } from "@/lib/dates";

type LimitCardProps = {
  row: BudgetRow;
  months: string[];
  reason: string;
  isOn: boolean;
  amount: number;
  onSwitch: (isOn: boolean) => void;
  onChange: (amount: number) => void;
};

const step = 5000;

const thumbClass =
  "[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-current [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-current";

export function LimitCard({
  row: { category, pastMonths, usual, limit, choices },
  months,
  reason,
  isOn,
  amount,
  onSwitch,
  onChange,
}: LimitCardProps) {
  const { formatAmount, isHidden } = useAmounts();
  const difference = amount - (limit ?? usual);
  const highest = Math.max(
    usual,
    limit ?? 0,
    choices[choices.length - 1] * 100,
  );
  const max = Math.ceil((highest * 1.3) / step) * step;
  // The middle of the slider's thumb stops 10px before each end.
  const getLeft = (paise: number) =>
    `calc(0.625rem + (100% - 1.25rem) * ${Math.max(0, (paise - step) / (max - step))})`;

  function getDifferenceText() {
    if (difference === 0) return "Same as now";
    const than = limit === null ? "than usual" : "than now";
    return (
      <>
        <Amount paise={Math.abs(difference)} />{" "}
        {difference < 0 ? "less" : "more"} {than}
      </>
    );
  }

  return (
    <li
      className={cn(
        "flex animate-rise flex-col gap-3 rounded-2xl border bg-card p-4 tabular-nums shadow-xs transition-colors md:p-5",
        isOn ? "border-primary" : "border-border",
      )}
    >
      <div className="flex items-start gap-3">
        <CategoryBadge name={category.icon} type={category.type} />
        <div className="min-w-0 flex-1">
          <h3 className="wrap-anywhere font-semibold">{category.name}</h3>
          <p className="text-sm text-muted">
            {limit === null ? (
              "No limit now"
            ) : (
              <>
                Limit now <Amount paise={limit} />
              </>
            )}
          </p>
        </div>
        <div className={cn("text-right", !isOn && "opacity-50")}>
          <p className="text-2xl font-bold tracking-tight">
            <Amount paise={amount} />
          </p>
          <p className="text-sm text-muted">{getDifferenceText()}</p>
        </div>
      </div>
      <p className="text-sm">{reason}</p>
      <div className="mt-auto">
        <div
          className="relative"
          style={{ color: `var(--color-chart-${category.type})` }}
        >
          <span
            aria-hidden
            className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-border"
          >
            <span
              className="block h-full bg-current"
              style={{ width: getLeft(amount) }}
            />
          </span>
          <input
            type="range"
            min={step}
            max={max}
            step={step}
            value={amount}
            onChange={(event) => onChange(Number(event.target.value))}
            aria-label={`New limit for ${category.name}`}
            aria-valuetext={isHidden ? "hidden amount" : formatAmount(amount)}
            className={cn(
              "relative block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
              thumbClass,
            )}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-1 size-0 -translate-x-1/2 border-x-6 border-b-8 border-x-transparent border-b-muted"
            style={{ left: getLeft(usual) }}
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          <span aria-hidden>▲ </span>
          Usually <Amount paise={usual} />.{" "}
          {pastMonths.map((paise, index) => (
            <span key={months[index]} className="whitespace-nowrap">
              {index > 0 && ", "}
              {formatShortMonth(months[index])} <Amount paise={paise} />
            </span>
          ))}
        </p>
      </div>
      <Switch checked={isOn} onChange={onSwitch}>
        Use this limit
      </Switch>
    </li>
  );
}
