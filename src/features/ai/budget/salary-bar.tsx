import type { ReactNode } from "react";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import {
  getIncomeParts,
  type BudgetPlan,
  type BudgetRow,
} from "@/features/ai/budget/budget-plan";
import { categoryTypes } from "@/lib/categories";
import { cn } from "@/lib/cn";

type SalaryBarProps = {
  title: string;
  plan: BudgetPlan;
  getAmount: (row: BudgetRow) => number;
  action?: ReactNode;
};

// The whole income as one bar, and what is still free at its end.
export function SalaryBar({ title, plan, getAmount, action }: SalaryBarProps) {
  const { income, spentEachMonth } = plan;
  const { parts, left } = getIncomeParts(plan, getAmount);

  return (
    <Card className="@container tabular-nums">
      <SectionTitle action={action}>{title}</SectionTitle>
      <p className={cn("text-sm text-muted", action ? "@2xl:-mt-3" : "-mt-3")}>
        You have <Amount paise={income} /> a month and usually spend{" "}
        <Amount paise={spentEachMonth} />. A category without a limit counts as
        what you usually spend.
      </p>
      <div
        aria-hidden
        className="mt-5 flex h-14 gap-1 overflow-hidden rounded-xl"
      >
        {parts.map(({ type, paise }) => (
          <span
            key={type}
            className={cn(
              "min-w-1 basis-0 transition-[flex-grow] duration-500",
              categoryTypes[type].dotClass,
            )}
            style={{ flexGrow: paise }}
          />
        ))}
        {left > 0 && (
          <span
            className="min-w-1 basis-0 bg-border transition-[flex-grow] duration-500"
            style={{ flexGrow: left }}
          />
        )}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        {parts.map(({ type, paise }) => (
          <Part
            key={type}
            label={categoryTypes[type].label}
            dotClass={categoryTypes[type].dotClass}
          >
            <Amount paise={paise} />
          </Part>
        ))}
        <Part
          label={left < 0 ? "Over your income" : "Left to spare"}
          dotClass="bg-border-strong"
          className={left < 0 ? "text-danger" : "text-success"}
        >
          <Amount paise={Math.abs(left)} />
        </Part>
      </dl>
    </Card>
  );
}

function Part({
  label,
  dotClass,
  className,
  children,
}: {
  label: string;
  dotClass: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm text-muted">
        <span aria-hidden className={cn("size-2.5 rounded-xs", dotClass)} />
        {label}
      </dt>
      <dd className={cn("text-xl font-bold tracking-tight", className)}>
        {children}
      </dd>
    </div>
  );
}
