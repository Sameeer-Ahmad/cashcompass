import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  type LucideIcon,
} from "lucide-react";
import { Amount } from "@/components/ui/amount";
import { useAddToMonth } from "@/hooks/use-add-to-month";
import { useMonth } from "@/hooks/use-month";
import { cn } from "@/lib/cn";
import { formatMonthName } from "@/lib/dates";
import { formatCount } from "@/lib/text";
import { getDailyAllowance, type Totals } from "@/lib/totals";

export function MoneyLeft({ totals }: { totals: Totals }) {
  const { month, today, thisMonth } = useMonth();
  const { add, addSalary } = useAddToMonth();
  const { received, spent, saved, left } = totals;
  const isOverspent = left < 0;
  const allowance = getDailyAllowance(left, month, today);
  const whole = Math.max(received, spent + saved);
  // Refunds can take what was spent below zero.
  const getWidth = (paise: number) => `${(Math.max(0, paise) / whole) * 100}%`;

  function getTitle() {
    if (isOverspent) return "Overspent";
    if (month < thisMonth) return `Left over in ${formatMonthName(month)}`;
    return "Money left";
  }

  return (
    <section className="grid animate-rise gap-6 rounded-2xl bg-linear-to-br from-hero to-hero-end p-4 text-hero-foreground shadow-xs md:gap-8 md:p-8">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-12">
        <div className="min-w-0">
          <h2 className="text-hero-muted">{getTitle()}</h2>
          <p
            className={cn(
              "mt-1 text-3xl font-bold tracking-tight wrap-anywhere min-[25rem]:text-4xl md:text-5xl",
              isOverspent && "text-hero-danger",
            )}
          >
            <Amount paise={left} />
          </p>
          {allowance && (
            <p className="mt-2 text-hero-muted">
              About{" "}
              <span className="font-semibold text-hero-foreground">
                <Amount paise={allowance.perDay} /> a day
              </span>{" "}
              for {formatCount(allowance.days, "day")}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <div
            aria-hidden
            className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-hero-foreground/15"
          >
            <span
              className="bg-hero-foreground transition-[width] duration-700 ease-out starting:w-0!"
              style={{ width: getWidth(spent) }}
            />
            <span
              className="bg-hero-accent transition-[width] duration-700 ease-out starting:w-0!"
              style={{ width: getWidth(saved) }}
            />
          </div>
          <dl className="mt-4 flex flex-wrap gap-x-3 gap-y-2">
            <Part label="Received" paise={received} />
            <Part label="Spent" paise={spent} dotClass="bg-hero-foreground" />
            <Part label="Saved" paise={saved} dotClass="bg-hero-accent" />
          </dl>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <AddButton icon={ArrowUpRight} onClick={() => add("spent")}>
          I spent
        </AddButton>
        <AddButton icon={PiggyBank} onClick={() => add("saved")}>
          I saved
        </AddButton>
        <AddButton
          icon={ArrowDownLeft}
          onClick={() => (month === thisMonth ? add("received") : addSalary())}
        >
          I received
        </AddButton>
      </div>
    </section>
  );
}

function Part({
  label,
  paise,
  dotClass,
}: {
  label: string;
  paise: number;
  dotClass?: string;
}) {
  return (
    <div className="flex-1 basis-1/4">
      <dt className="flex items-center gap-1.5 text-xs text-hero-muted">
        {dotClass && (
          <span className={cn("size-2 rounded-full", dotClass)} aria-hidden />
        )}
        {label}
      </dt>
      <dd className="font-semibold whitespace-nowrap md:text-base">
        <Amount paise={paise} />
      </dd>
    </div>
  );
}

function AddButton({
  icon: Icon,
  onClick,
  children,
}: {
  icon: LucideIcon;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg bg-hero-foreground/10 px-2 py-2.5 text-sm font-semibold transition hover:bg-hero-foreground/20 active:scale-98 focus-visible:outline-hero-accent sm:flex-row"
    >
      <Icon className="size-4 text-hero-muted" aria-hidden />
      {children}
    </button>
  );
}
