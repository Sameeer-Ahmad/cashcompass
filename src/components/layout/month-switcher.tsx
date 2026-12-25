import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { popoverClass } from "@/components/ui/popover-class";
import { useMonth } from "@/hooks/use-month";
import { cn } from "@/lib/cn";
import { addMonths, formatMonth, formatShortMonth } from "@/lib/dates";

const monthNumbers = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);

export function MonthSwitcher() {
  const { month, thisMonth, changeMonth } = useMonth();
  const id = useId();
  const popoverRef = useRef<HTMLDialogElement>(null);
  const [year, setYear] = useState(Number(month.slice(0, 4)));

  function pickMonth(newMonth: string) {
    changeMonth(newMonth);
    popoverRef.current?.hidePopover();
  }

  return (
    <div className="flex items-center rounded-xl border border-border bg-card transition-colors hover:border-border-strong">
      <IconButton
        label="Previous month"
        className="hover:bg-transparent"
        icon={ChevronLeft}
        onClick={() => changeMonth(addMonths(month, -1))}
      />
      <button
        type="button"
        popoverTarget={id}
        aria-label={`${formatMonth(month)}. Choose another month`}
        className="min-h-11 min-w-18 cursor-pointer rounded-lg text-sm font-semibold transition-colors hover:text-link sm:min-w-38 sm:text-base"
      >
        <span className="sm:hidden">
          {formatShortMonth(month)} {month.slice(0, 4)}
        </span>
        <span className="max-sm:hidden">{formatMonth(month)}</span>
      </button>
      <IconButton
        label="Next month"
        className="hover:bg-transparent"
        icon={ChevronRight}
        onClick={() => changeMonth(addMonths(month, 1))}
      />
      <dialog
        ref={popoverRef}
        id={id}
        popover="auto"
        aria-label="Choose a month"
        onToggle={(event) => {
          if (event.newState === "open") setYear(Number(month.slice(0, 4)));
        }}
        className={cn(popoverClass, "w-72 p-3")}
      >
        <div className="flex items-center justify-between">
          <IconButton
            label="Previous year"
            icon={ChevronLeft}
            disabled={year === 2000}
            onClick={() => setYear(year - 1)}
          />
          <span aria-live="polite" className="font-semibold">
            {year}
          </span>
          <IconButton
            label="Next year"
            icon={ChevronRight}
            disabled={year === 2099}
            onClick={() => setYear(year + 1)}
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {monthNumbers.map((number) => {
            const option = `${year}-${number}`;
            return (
              <button
                key={option}
                type="button"
                aria-label={formatMonth(option)}
                aria-pressed={option === month}
                aria-current={option === thisMonth ? "date" : undefined}
                onClick={() => pickMonth(option)}
                className="min-h-11 cursor-pointer rounded-lg text-sm font-medium hover:bg-foreground/5 aria-pressed:bg-primary aria-pressed:text-on-primary aria-[current=date]:font-bold aria-[current=date]:underline aria-[current=date]:underline-offset-4"
              >
                {formatShortMonth(option)}
              </button>
            );
          })}
        </div>
        {month !== thisMonth && (
          <Button
            variant="secondary"
            onClick={() => pickMonth(thisMonth)}
            className="mt-2 w-full"
          >
            Back to this month
          </Button>
        )}
      </dialog>
    </div>
  );
}
