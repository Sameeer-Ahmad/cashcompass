import { useState, type PointerEvent } from "react";
import { getAxisTop } from "@/components/charts/axis";
import { Amount } from "@/components/ui/amount";
import { useAmounts } from "@/hooks/use-amounts";
import { cn } from "@/lib/cn";
import { formatShortRupees } from "@/lib/money";

export type Line = {
  label: string;
  // One for each point. It can stop before the others.
  values: number[];
  strokeClass: string;
  dotClass: string;
  isDashed?: boolean;
};

type LineChartProps = {
  lines: Line[];
  pointCount: number;
  startPoint: number;
  getPointLabel: (point: number) => string;
  axisLabels: string[];
};

// Hidden from screen readers, so write the same numbers next to it.
export function LineChart({
  lines,
  pointCount,
  startPoint,
  getPointLabel,
  axisLabels,
}: LineChartProps) {
  const { isHidden } = useAmounts();
  const [activePoint, setActivePoint] = useState<number>();
  const values = lines.flatMap((line) => line.values);
  const highest = Math.max(0, ...values);
  const lowest = Math.min(0, ...values);
  const bottom = lowest < 0 ? -getAxisTop(-lowest) : 0;
  const top = highest > 0 || bottom === 0 ? getAxisTop(highest || 100) : 0;
  const point = Math.min(activePoint ?? startPoint, pointCount - 1);

  const getX = (index: number) => (index / Math.max(1, pointCount - 1)) * 100;
  const getY = (paise: number) => ((top - paise) / (top - bottom)) * 100;
  const getPath = (line: Line) =>
    line.values
      .map(
        (paise, index) => `${index ? "L" : "M"}${getX(index)} ${getY(paise)}`,
      )
      .join("");
  // Leaves out a line whose label would cover the one for ₹0.
  const gridLines = [
    ...new Set([top, bottom < 0 ? 0 : top / 2, bottom]),
  ].filter((paise) => paise === 0 || Math.abs(getY(paise) - getY(0)) > 10);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.round(
      ((event.clientX - left) / width) * (pointCount - 1),
    );
    setActivePoint(Math.min(pointCount - 1, Math.max(0, index)));
  }

  return (
    <div aria-hidden className="tabular-nums">
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        {lines.map(({ label, values, strokeClass, isDashed }) => (
          <li key={label} className="flex items-center gap-2">
            <svg viewBox="0 0 20 2" className="h-0.5 w-5">
              <path
                d="M0 1H20"
                strokeWidth="2"
                strokeDasharray={isDashed ? "4 4" : undefined}
                className={strokeClass}
              />
            </svg>
            {label}
            {point < values.length && (
              <span className="font-semibold text-foreground">
                <Amount paise={values[point]} />
              </span>
            )}
          </li>
        ))}
        <li className="ml-auto">{getPointLabel(point)}</li>
      </ul>
      <div className={cn(!isHidden && "ml-12")}>
        <div
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onPointerLeave={() => setActivePoint(undefined)}
          className="relative mt-5 h-44 touch-pan-y"
        >
          {gridLines.map((paise) => (
            <div
              key={paise}
              className={cn(
                "absolute inset-x-0 border-t",
                paise === 0 ? "border-border-strong" : "border-border",
              )}
              style={{ top: `${getY(paise)}%` }}
            >
              {!isHidden && (
                <span className="absolute right-full -translate-y-1/2 pr-2 text-xs whitespace-nowrap text-muted">
                  {formatShortRupees(paise)}
                </span>
              )}
            </div>
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="relative size-full animate-reveal overflow-visible fill-none"
          >
            {lines.map((line) => (
              <path
                key={line.label}
                d={getPath(line)}
                vectorEffect="non-scaling-stroke"
                strokeWidth={line.isDashed ? 2 : 2.5}
                strokeDasharray={line.isDashed ? "5 5" : undefined}
                strokeLinejoin="round"
                className={line.strokeClass}
              />
            ))}
          </svg>
          {activePoint !== undefined && (
            <span
              className="absolute inset-y-0 w-px bg-border-strong"
              style={{ left: `${getX(point)}%` }}
            />
          )}
          {lines.map(
            ({ label, values, dotClass, isDashed }) =>
              point < values.length &&
              // A dashed line gets its dot only while they point at it.
              (!isDashed || activePoint !== undefined) && (
                <span
                  key={label}
                  className={cn(
                    "absolute size-3 -translate-1/2 rounded-full border-2 border-card",
                    dotClass,
                  )}
                  style={{
                    left: `${getX(point)}%`,
                    top: `${getY(values[point])}%`,
                  }}
                />
              ),
          )}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted">
          {axisLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
