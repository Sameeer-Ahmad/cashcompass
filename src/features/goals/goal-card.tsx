import {
  ChevronDown,
  CircleCheck,
  Ellipsis,
  Pencil,
  Trash2,
} from "lucide-react";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Menu } from "@/components/ui/menu";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useMonth } from "@/hooks/use-month";
import { formatDay, formatMonth } from "@/lib/dates";
import {
  getMonthlyPart,
  type Deposit,
  type Goal,
  type GoalProgress,
} from "@/lib/goals";
import { formatCount } from "@/lib/text";

type GoalCardProps = {
  goal: Goal;
  progress: GoalProgress;
  deposits: Deposit[];
  onPutIn: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function GoalCard({
  goal,
  progress,
  deposits,
  onPutIn,
  onEdit,
  onDelete,
}: GoalCardProps) {
  const { today } = useMonth();
  const { state, saved, remaining, fraction } = progress;

  return (
    <Card className="grid content-start gap-4 tabular-nums">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 pt-1.5">
          <h2 className="text-lg font-semibold wrap-anywhere">{goal.name}</h2>
          <p className="text-sm text-muted">By {formatMonth(goal.endMonth)}</p>
        </div>
        <Menu
          label={`More for ${goal.name}`}
          trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
          items={[
            { label: "Edit", icon: Pencil, onSelect: onEdit },
            { label: "Delete", icon: Trash2, onSelect: onDelete },
          ]}
        />
      </div>
      <div className="grid gap-2">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span>
            <span className="text-2xl font-bold tracking-tight proportional-nums">
              <Amount paise={saved} />
            </span>{" "}
            <span className="text-muted">
              of <Amount paise={goal.targetInPaise} />
            </span>
          </span>
          <span className="font-semibold">{Math.floor(fraction * 100)}%</span>
        </p>
        <ProgressBar
          fraction={fraction}
          className={state === "done" ? "bg-success" : "bg-brand"}
        />
        {remaining > 0 && (
          <p className="text-sm text-muted">
            <Amount paise={remaining} /> to go
          </p>
        )}
      </div>
      <GoalAdvice goal={goal} progress={progress} />
      {state !== "done" && (
        <Button variant="secondary" onClick={onPutIn}>
          Put money in
        </Button>
      )}
      {deposits.length > 0 && (
        <details className="group border-t border-border pt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg text-sm font-medium [&::-webkit-details-marker]:hidden">
            <span>
              You put in <Amount paise={saved - goal.startingAmountInPaise} />
            </span>
            <span className="flex items-center gap-1 text-link">
              <span className="group-open:hidden">Show</span>
              <span className="hidden group-open:inline">Hide</span>
              <ChevronDown
                className="size-5 group-open:rotate-180"
                aria-hidden
              />
            </span>
          </summary>
          <ul className="-mx-2">
            {deposits.map((deposit) => (
              <TransactionRow
                key={deposit.id}
                transaction={deposit}
                day={formatDay(deposit.date, today)}
              />
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function GoalAdvice({
  goal,
  progress,
}: {
  goal: Goal;
  progress: GoalProgress;
}) {
  const {
    state,
    remaining,
    monthCount,
    monthsAfter,
    putThisMonth,
    leftThisMonth,
    eachMonthAfter,
    eachMonthIfSkipped,
    isBehind,
  } = progress;

  if (state === "done")
    return (
      <p className="flex items-center gap-2 font-medium text-success">
        <CircleCheck className="size-5 shrink-0" aria-hidden />
        You've saved all of it. Well done!
      </p>
    );
  if (state === "ended")
    return (
      <p className="text-warning">
        The time for this goal is over. Edit it to pick a later month.
      </p>
    );
  if (state === "upcoming")
    return (
      <p className="text-muted">
        Starts in {formatMonth(goal.startMonth)}, with{" "}
        <Amount paise={getMonthlyPart(remaining, monthCount)} /> a month for{" "}
        {formatCount(monthCount, "month")}.
      </p>
    );

  return (
    <div className="grid gap-1 text-sm text-muted">
      <p className="text-base font-medium text-foreground">
        {leftThisMonth > 0 ? (
          <>
            Put in <Amount paise={leftThisMonth} />
            {putThisMonth > 0 && " more"} this month
          </>
        ) : (
          "This month's part is done"
        )}
      </p>
      {monthsAfter > 0 && eachMonthAfter > 0 && (
        <p>
          Then <Amount paise={eachMonthAfter} /> a month for{" "}
          {formatCount(monthsAfter, "month")}.
        </p>
      )}
      {leftThisMonth > 0 && monthsAfter > 0 && (
        <p>
          If you skip this month, it's <Amount paise={eachMonthIfSkipped} /> a
          month.
        </p>
      )}
      {isBehind && (
        <p className="font-medium text-warning">
          You're a little behind. The amounts above will catch you up.
        </p>
      )}
    </div>
  );
}
