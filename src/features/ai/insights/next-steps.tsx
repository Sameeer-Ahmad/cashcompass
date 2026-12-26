import { Link } from "react-router";
import type { AiResults, NextStepPage } from "@/lib/ai";

const pages: Record<NextStepPage, { to: string; label: string }> = {
  budget: { to: "/guide/budget-planner", label: "Plan your limits" },
  coach: { to: "/guide/savings-coach", label: "Find savings" },
  goals: { to: "/goals", label: "See your goals" },
  bills: { to: "/bills", label: "See your bills" },
};

type NextStepsProps = { steps: AiResults["insights"]["nextSteps"] };

export function NextSteps({ steps }: NextStepsProps) {
  if (steps.length === 0) return null;

  return (
    <section className="animate-rise rounded-2xl bg-linear-to-br from-hero to-hero-end p-4 text-hero-foreground shadow-xs md:p-8">
      <h2 className="text-xl font-semibold">What you should do next</h2>
      <ol className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 lg:auto-cols-fr lg:grid-flow-col">
        {steps.map(({ page, title, text }, index) => (
          <li key={page} className="flex gap-3">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-hero-foreground/15 text-sm font-semibold"
            >
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-col items-start wrap-anywhere">
              <h3 className="pt-1 font-semibold">{title}</h3>
              <p className="mt-1 mb-4 text-hero-muted">{text}</p>
              <Link
                to={pages[page].to}
                className="mt-auto inline-flex min-h-11 items-center rounded-lg bg-hero-foreground px-4 text-sm font-semibold text-hero hover:bg-hero-muted"
              >
                {pages[page].label}
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
