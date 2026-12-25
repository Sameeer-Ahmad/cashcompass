import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { cn } from "@/lib/cn";
import {
  categoryTypeNames,
  categoryTypes,
  type CategoryType,
} from "@/lib/categories";

const chartHeight = 96;

export type Bar = {
  // A date or a month.
  id: string;
  title: string;
  axisLabel: string;
  byType: Record<CategoryType, number>;
};

type MoneyOutBarsProps = {
  title: string;
  bars: Bar[];
  onPick: (id: string) => void;
};

// Hidden from screen readers, because the list below has the same entries and totals.
export function MoneyOutBars({ title, bars, onPick }: MoneyOutBarsProps) {
  const [activeId, setActiveId] = useState<string>();
  const totals = bars.map(({ byType }) =>
    Object.values(byType).reduce((sum, amount) => sum + amount, 0),
  );
  // On a day with refunds, a type can be below zero.
  const heights = bars.map(({ byType }) =>
    Object.values(byType).reduce((sum, amount) => sum + Math.max(0, amount), 0),
  );
  const highest = Math.max(...heights);
  if (highest === 0) return null;

  const activeIndex = bars.findIndex(({ id }) => id === activeId);
  const usedTypes = categoryTypeNames.filter((type) =>
    bars.some(({ byType }) => byType[type] > 0),
  );

  return (
    <div aria-hidden onPointerLeave={() => setActiveId(undefined)}>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted">
        <p>
          {activeIndex === -1 ? (
            title
          ) : (
            <>
              {bars[activeIndex].title}:{" "}
              <span className="font-semibold text-foreground">
                <Amount paise={Math.abs(totals[activeIndex])} />{" "}
                {totals[activeIndex] < 0 ? "came back" : "out"}
              </span>
            </>
          )}
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {usedTypes.map((type) => (
            <li key={type} className="flex items-center gap-1.5">
              <span
                className={cn(
                  "size-2 rounded-full",
                  categoryTypes[type].dotClass,
                )}
              />
              {categoryTypes[type].label}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex">
        {bars.map(({ id, axisLabel, byType }, index) => (
          <button
            key={id}
            type="button"
            tabIndex={-1}
            disabled={heights[index] === 0 && totals[index] === 0}
            onPointerEnter={() => setActiveId(id)}
            onClick={() => onPick(id)}
            className="flex min-w-0 flex-1 flex-col justify-end px-px enabled:cursor-pointer"
          >
            <span
              className="flex flex-col justify-end"
              style={{ minHeight: chartHeight }}
            >
              <span
                className={cn(
                  "mx-auto flex w-full max-w-8 origin-bottom animate-grow-up transition-opacity flex-col gap-0.5 overflow-hidden rounded-t",
                  activeId && activeId !== id && "opacity-40",
                )}
              >
                {heights[index] === 0 && <span className="h-0.5 bg-border" />}
                {usedTypes.map(
                  (type) =>
                    byType[type] > 0 && (
                      <span
                        key={type}
                        className={categoryTypes[type].dotClass}
                        style={{
                          // Small amounts stay visible next to a day with rent.
                          height: Math.max(
                            3,
                            (byType[type] / highest) * chartHeight,
                          ),
                        }}
                      />
                    ),
                )}
              </span>
            </span>
            <span className="mt-1 flex h-4 justify-center text-xs whitespace-nowrap text-muted">
              {axisLabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
