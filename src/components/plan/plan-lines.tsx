import { Amount } from "@/components/ui/amount";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/cn";
import {
  targetNames,
  targets,
  toPercent,
  type Plan,
  type TargetName,
} from "@/lib/plan";

export function PlanLines({ plan }: { plan: Plan }) {
  return (
    <ul className="grid gap-5 tabular-nums">
      {targetNames.map((name) => (
        <TargetLine key={name} name={name} plan={plan} />
      ))}
    </ul>
  );
}

function TargetLine({ name, plan }: { name: TargetName; plan: Plan }) {
  const { isSaving, doneWord } = targets[name];
  const { label, target, actual, left, isOver } = plan.targets[name];
  const isReached = isSaving && left <= 0;

  function getBarColor() {
    if (isOver) return "bg-danger";
    return isReached ? "bg-success" : "bg-brand";
  }

  function renderLeft() {
    if (isReached) return target > 0 ? "Target reached" : "No target";
    const amount = <Amount paise={Math.abs(left)} />;
    if (isSaving) return <>{amount} to go</>;
    return (
      <>
        {amount} {isOver ? "over" : "left"}
      </>
    );
  }

  return (
    <li>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="text-sm text-muted">
          <span
            className={cn(
              "font-semibold",
              isOver ? "text-danger" : "text-foreground",
            )}
          >
            {Math.max(0, Math.round((actual / plan.income) * 100))}% {doneWord}
          </span>{" "}
          / {toPercent(target, plan.income)}% target
        </span>
      </div>
      <ProgressBar
        fraction={target > 0 ? actual / target : Number(actual > 0)}
        className={getBarColor()}
      />
      <div className="mt-1.5 flex justify-between gap-3 text-sm text-muted">
        <span>
          <Amount paise={actual} /> of <Amount paise={target} />
        </span>
        <span
          className={cn(
            isOver && "font-semibold text-danger",
            isReached && target > 0 && "font-semibold text-success",
          )}
        >
          {renderLeft()}
        </span>
      </div>
    </li>
  );
}
