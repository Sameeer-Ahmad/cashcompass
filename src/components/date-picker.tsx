import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { IconButton } from "@/components/ui/icon-button";
import { popoverClass } from "@/components/ui/popover-class";
import { cn } from "@/lib/cn";
import {
  addDays,
  addMonths,
  formatDate,
  formatMonth,
  getDayInMonth,
  getDayOfMonth,
  getFirstDay,
  getMonth,
  getToday,
  getWeekday,
  getWeekdayName,
  getWeekEnd,
  type WeekStart,
} from "@/lib/dates";

const firstDate = "2000-01-01";
const lastDate = "2099-12-31";

const arrowSteps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

type DatePickerProps = {
  label: string;
  value: string;
  latest?: string;
  weekStart: WeekStart;
  onChange: (date: string) => void;
  className?: string;
  children: ReactNode;
};

// A button that opens a calendar.
export function DatePicker({
  label,
  value,
  latest = lastDate,
  weekStart,
  onChange,
  className,
  children,
}: DatePickerProps) {
  const id = useId();
  const calendarRef = useRef<HTMLDialogElement>(null);
  // The arrow keys move this day, and its month is the one on screen.
  const [activeDay, setActiveDay] = useState(value);
  const today = getToday();
  const month = getMonth(activeDay);
  const firstCell = addDays(getWeekEnd(getFirstDay(month), weekStart), -6);
  // Always six weeks, so the calendar keeps its height.
  const days = Array.from({ length: 42 }, (_, index) =>
    addDays(firstCell, index),
  );

  function showMonth(newMonth: string) {
    const day = getDayInMonth(newMonth, getDayOfMonth(activeDay));
    setActiveDay(day < latest ? day : latest);
  }

  function focusActiveDay() {
    calendarRef.current
      ?.querySelector<HTMLElement>("[data-day][tabindex='0']")
      ?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    const step = arrowSteps[event.key];
    if (!step) return;
    event.preventDefault();
    const day = addDays(activeDay, step);
    if (day < firstDate || day > latest) return;
    flushSync(() => setActiveDay(day));
    focusActiveDay();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        className={cn("min-h-11 cursor-pointer", className)}
      >
        {children}
      </button>
      <dialog
        ref={calendarRef}
        id={id}
        popover="auto"
        aria-label="Pick a day"
        onBeforeToggle={(event) => {
          if (event.newState === "open") setActiveDay(value);
        }}
        onToggle={(event) => {
          if (event.newState === "open") focusActiveDay();
        }}
        className={cn(popoverClass, "w-76 border-border-strong p-3")}
      >
        <div className="flex items-center justify-between">
          <IconButton
            label="Previous month"
            icon={ChevronLeft}
            disabled={month === getMonth(firstDate)}
            onClick={() => showMonth(addMonths(month, -1))}
          />
          <span aria-live="polite" className="font-semibold">
            {formatMonth(month)}
          </span>
          <IconButton
            label="Next month"
            icon={ChevronRight}
            disabled={month === getMonth(latest)}
            onClick={() => showMonth(addMonths(month, 1))}
          />
        </div>
        <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-xs">
          {days.slice(0, 7).map((day) => (
            <span key={day} className="py-1 text-muted">
              {getWeekdayName(getWeekday(day)).slice(0, 2)}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              data-day={day}
              tabIndex={day === activeDay ? 0 : -1}
              aria-label={formatDate(day)}
              aria-pressed={day === value}
              aria-current={day === today ? "date" : undefined}
              disabled={day < firstDate || day > latest}
              onKeyDown={handleKeyDown}
              onClick={() => {
                onChange(day);
                calendarRef.current?.hidePopover();
              }}
              className={cn(
                "h-10 cursor-pointer rounded-lg text-sm font-medium tabular-nums -outline-offset-2 hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:bg-primary aria-pressed:text-on-primary aria-[current=date]:not-aria-pressed:bg-foreground/10",
                getMonth(day) !== month && "text-muted",
              )}
            >
              {getDayOfMonth(day)}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}

// The same calendar behind a button that looks like a form field.
export function DateField({
  label,
  error,
  ...props
}: Omit<DatePickerProps, "className" | "children"> & { error?: string }) {
  return (
    <div className="grid gap-1.5">
      <span aria-hidden className="text-sm font-medium">
        {label}
      </span>
      <DatePicker
        label={`${label} ${formatDate(props.value)}. Pick another day`}
        className="flex items-center justify-between gap-3 rounded-lg border border-muted/70 bg-card px-3 tabular-nums"
        {...props}
      >
        {formatDate(props.value)}
        <CalendarDays className="size-4 text-muted" aria-hidden />
      </DatePicker>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
