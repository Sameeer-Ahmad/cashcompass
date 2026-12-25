import { LineChart } from "@/components/charts/line-chart";
import { addMonths, formatMonthName, formatShortDate } from "@/lib/dates";
import { formatPercent } from "@/lib/money";

type SpendingPaceProps = {
  month: string;
  // What was spent up to each day.
  now: number[];
  before: number[];
};

export function SpendingPace({ month, now, before }: SpendingPaceProps) {
  const dayCount = Math.max(31, now.length, before.length);
  if (now.length === 0 || Math.max(...now, ...before) <= 0)
    return <p className="text-muted">No spending yet this month.</p>;

  const lastMonthName = formatMonthName(addMonths(month, -1));
  const spentNow = now[now.length - 1];
  const spentBefore = before[Math.min(now.length, before.length) - 1] ?? 0;

  function renderComparison() {
    if (spentNow < 0) return "More came back than you spent this month.";
    if (spentBefore <= 0)
      return `There's nothing in ${lastMonthName} to compare with.`;
    const change = formatPercent(Math.abs(spentNow - spentBefore), spentBefore);
    if (change === "0%")
      return `About the same as by this day in ${lastMonthName}.`;
    return (
      <>
        You've spent{" "}
        <strong className="font-semibold text-foreground">
          {change} {spentNow > spentBefore ? "more" : "less"}
        </strong>{" "}
        than by this day in {lastMonthName}.
      </>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 tabular-nums">
      <p className="text-muted">{renderComparison()}</p>
      <LineChart
        lines={[
          {
            label: formatMonthName(month),
            values: now,
            strokeClass: "stroke-brand",
            dotClass: "bg-brand",
          },
          {
            label: lastMonthName,
            values: before,
            strokeClass: "stroke-muted",
            dotClass: "bg-muted",
            isDashed: true,
          },
        ]}
        pointCount={dayCount}
        startPoint={now.length - 1}
        getPointLabel={(day) =>
          day < now.length
            ? `Up to ${formatShortDate(`${month}-${String(day + 1).padStart(2, "0")}`)}`
            : `Up to day ${day + 1}`
        }
        axisLabels={["1", String(Math.ceil(dayCount / 2)), String(dayCount)]}
      />
    </div>
  );
}
