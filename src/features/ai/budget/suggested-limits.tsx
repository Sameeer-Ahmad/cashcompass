import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { ActionBar } from "@/components/ui/action-bar";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { SectionTitle } from "@/components/ui/section-title";
import { Segments } from "@/components/ui/segments";
import { AiNote, AiWarning } from "@/features/ai/ai-panel";
import {
  getLimitNow,
  sortSuggestions,
  type BudgetPlan,
  type BudgetRow,
} from "@/features/ai/budget/budget-plan";
import { LimitCard } from "@/features/ai/budget/limit-card";
import { SalaryBar } from "@/features/ai/budget/salary-bar";
import { formatMonthNames } from "@/features/ai/past-months";
import type { AiState } from "@/features/ai/use-ai-result";
import { saveMonthLimits } from "@/features/budgets/limit-data";
import { useUser } from "@/hooks/use-auth";
import { closeDialog } from "@/hooks/use-modal";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import type { AiResults } from "@/lib/ai";
import { formatMonth, formatMonthName } from "@/lib/dates";
import type { MonthLimit } from "@/lib/limits";
import { formatCount } from "@/lib/text";

type SuggestedLimitsProps = {
  ai: AiState<AiResults["budget"]>;
  result: AiResults["budget"];
  plan: BudgetPlan;
  month: string;
  monthLimits: MonthLimit[];
};

type Edit = { isOff?: boolean; amount?: number };

export function SuggestedLimits({
  ai,
  result,
  plan,
  month,
  monthLimits,
}: SuggestedLimitsProps) {
  const { uid } = useUser();
  const save = useSave();
  const showToast = useToast();
  const [view, setView] = useState<"now" | "suggested">("suggested");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [isReviewing, setIsReviewing] = useState(false);

  const { changes, fine, unknown } = sortSuggestions(plan.rows, result);
  const items = changes.map(({ row, amount, reason }) => {
    const { isOff = false, amount: ownAmount = amount } =
      edits[row.category.id] ?? {};
    return { row, reason, isOn: !isOff, amount: ownAmount };
  });
  const picked = items.filter(
    ({ row, isOn, amount }) => isOn && amount !== row.limit,
  );
  const getAfter = (row: BudgetRow) =>
    picked.find((item) => item.row === row)?.amount ?? getLimitNow(row);
  const difference = picked.reduce(
    (sum, { row, amount }) => sum + amount - getLimitNow(row),
    0,
  );

  function edit(id: string, change: Edit) {
    setEdits((edits) => ({ ...edits, [id]: { ...edits[id], ...change } }));
  }

  function applyLimits() {
    const newLimits = picked.map(({ row, amount }) => ({
      categoryId: row.category.id,
      amountInPaise: amount,
    }));
    const oldLimits = newLimits.map(({ categoryId }) => ({
      categoryId,
      amountInPaise: monthLimits.find(
        (limit) => limit.categoryId === categoryId,
      )?.amountInPaise,
    }));
    save(saveMonthLimits(uid, month, newLimits), "We couldn't save the limits");
    showToast({
      message: `${formatCount(newLimits.length, "limit")} set for ${formatMonthName(month)}`,
      action: {
        label: "Undo",
        onSelect: () =>
          save(
            saveMonthLimits(uid, month, oldLimits),
            "We couldn't undo that change",
          ),
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <SalaryBar
        title={`Where your money goes in ${formatMonth(month)}`}
        plan={plan}
        getAmount={view === "now" ? getLimitNow : getAfter}
        action={
          <Segments
            label="Compare"
            options={{ now: "Limits now", suggested: "With changes" }}
            value={view}
            onChange={setView}
          />
        }
      />
      <AiWarning ai={ai} />

      {items.length === 0 ? (
        <Card className="flex items-center gap-3 font-medium">
          <CircleCheck className="size-6 shrink-0 text-success" aria-hidden />
          All your limits already fit what you spend. No change is needed.
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {items.map(({ row, reason, isOn, amount }) => (
            <LimitCard
              key={row.category.id}
              row={row}
              months={plan.pastMonths}
              reason={reason}
              isOn={isOn}
              amount={amount}
              onSwitch={(isOn) => edit(row.category.id, { isOff: !isOn })}
              onChange={(amount) =>
                edit(row.category.id, { amount, isOff: false })
              }
            />
          ))}
        </ul>
      )}

      {fine.length > 0 && (
        <Card>
          <SectionTitle>No change needed</SectionTitle>
          <p className="-mt-3 mb-3 text-sm text-muted">
            These limits already fit what you usually spend.
          </p>
          <KeptRows rows={fine.map(({ row }) => row)} />
        </Card>
      )}
      {unknown.length > 0 && (
        <Card>
          <SectionTitle>No suggestion</SectionTitle>
          <p className="-mt-3 mb-3 text-sm text-muted">
            You can still set a limit for these yourself in Budget.
          </p>
          <KeptRows rows={unknown.map(({ row }) => row)} />
        </Card>
      )}

      <AiNote
        ai={ai}
        basedOn={`your spending in ${formatMonthNames(plan.pastMonths)}`}
      />

      {items.length > 0 && (
        <ActionBar
          label="Review"
          disabled={picked.length === 0}
          onAction={() => setIsReviewing(true)}
        >
          {picked.length === 0 ? (
            "No changes picked"
          ) : (
            <Difference paise={difference} />
          )}
        </ActionBar>
      )}

      {isReviewing && (
        <Dialog
          title={`Set ${formatCount(picked.length, "limit")} for ${formatMonthName(month)}?`}
          onClose={() => setIsReviewing(false)}
        >
          <DialogForm
            onSubmit={(event) => {
              event.preventDefault();
              closeDialog(event.currentTarget);
              applyLimits();
            }}
            footer={
              <>
                <CancelButton />
                <Button type="submit">Set limits</Button>
              </>
            }
          >
            <p className="text-muted">
              Only {formatMonth(month)} changes. You can undo it right after.
            </p>
            <ul className="divide-y divide-border tabular-nums">
              {picked.map(({ row: { category, limit }, amount }) => (
                <li
                  key={category.id}
                  className="flex justify-between gap-4 py-2.5"
                >
                  <span className="min-w-0 wrap-anywhere font-medium">
                    {category.name}
                  </span>
                  <span className="text-right">
                    <span className="text-muted">
                      {limit === null ? "No limit" : <Amount paise={limit} />} →
                    </span>{" "}
                    <strong className="font-semibold">
                      <Amount paise={amount} />
                    </strong>
                  </span>
                </li>
              ))}
            </ul>
            <p className="rounded-lg bg-brand/10 p-3 tabular-nums">
              <Difference paise={difference} />
            </p>
          </DialogForm>
        </Dialog>
      )}
    </div>
  );
}

function Difference({ paise }: { paise: number }) {
  if (paise === 0) return "The same in all as before";
  return (
    <>
      <strong className="font-semibold">
        <Amount paise={Math.abs(paise)} />
      </strong>{" "}
      {paise < 0 ? "less" : "more"} a month in all
    </>
  );
}

function KeptRows({ rows }: { rows: BudgetRow[] }) {
  return (
    <ul className="grid gap-x-10 tabular-nums sm:grid-cols-2">
      {rows.map(({ category, usual, limit }) => (
        <li key={category.id} className="flex items-center gap-3 py-2">
          <CategoryBadge name={category.icon} type={category.type} />
          <span className="min-w-0 flex-1 wrap-anywhere font-medium">
            {category.name}
          </span>
          <span className="text-right text-sm">
            <span className="block font-semibold">
              {limit === null ? "No limit" : <Amount paise={limit} />}
            </span>
            <span className="text-muted">
              usually <Amount paise={usual} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
