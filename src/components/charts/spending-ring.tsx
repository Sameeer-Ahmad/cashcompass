import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { cn } from "@/lib/cn";
import {
  categoryTypeNames,
  categoryTypes,
  type CategoryType,
} from "@/lib/categories";
import { formatPercent } from "@/lib/money";
import type { Totals } from "@/lib/totals";

// All lengths on the ring are percentages of its outline.
const gap = 1;

export function SpendingRing({ totals }: { totals: Totals }) {
  const [activeType, setActiveType] = useState<CategoryType>();
  const { byType } = totals;
  // A type is below zero when more came back than was spent on it.
  const usedTypes = categoryTypeNames.filter((type) => byType[type] > 0);
  const whole = usedTypes.reduce((sum, type) => sum + byType[type], 0);

  if (whole === 0)
    return (
      <p className="text-muted">Add an expense to see where your money goes.</p>
    );

  const slices = usedTypes.map((type, index) => {
    const paiseBefore = usedTypes
      .slice(0, index)
      .reduce((sum, earlierType) => sum + byType[earlierType], 0);
    return {
      type,
      start: (paiseBefore / whole) * 100,
      length: (byType[type] / whole) * 100,
    };
  });

  return (
    <div className="@container">
      <div className="flex flex-col items-center gap-6 @md:flex-row">
        <div aria-hidden className="relative size-44 shrink-0">
          <svg viewBox="0 0 100 100" className="-rotate-90">
            {slices.map(({ type, length, start }) => (
              <circle
                key={type}
                cx="50"
                cy="50"
                r="43"
                fill="none"
                strokeWidth="12"
                pathLength="100"
                strokeDasharray={
                  slices.length === 1
                    ? undefined
                    : `${Math.max(length - gap, 0.5)} 100`
                }
                strokeDashoffset={-start}
                onPointerEnter={() => setActiveType(type)}
                onPointerLeave={() => setActiveType(undefined)}
                className={cn(
                  "animate-draw transition-opacity",
                  categoryTypes[type].strokeClass,
                  activeType && activeType !== type && "opacity-40",
                )}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs text-muted">
              {activeType ? categoryTypes[activeType].label : "Money out"}
            </span>
            <span className="font-semibold tabular-nums">
              <Amount
                paise={
                  activeType ? byType[activeType] : totals.spent + totals.saved
                }
              />
            </span>
          </div>
        </div>
        <ul className="w-full">
          {categoryTypeNames.map((type) => (
            <li
              key={type}
              onPointerEnter={() =>
                setActiveType(byType[type] > 0 ? type : undefined)
              }
              onPointerLeave={() => setActiveType(undefined)}
              className="flex items-center gap-3 py-1.5 text-sm tabular-nums"
            >
              <span
                className={cn(
                  "size-2.5 rounded-full",
                  categoryTypes[type].dotClass,
                )}
                aria-hidden
              />
              <span className="flex-1">{categoryTypes[type].label}</span>
              <span className="text-muted">
                <Amount paise={byType[type]} />
              </span>
              <span className="w-10 text-right font-semibold">
                {formatPercent(Math.max(0, byType[type]), whole)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
