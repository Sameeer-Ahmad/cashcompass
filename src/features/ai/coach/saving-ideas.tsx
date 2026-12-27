import { useState } from "react";
import { ActionBar } from "@/components/ui/action-bar";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { AiNote, AiWarning } from "@/features/ai/ai-panel";
import {
  getGoalPaths,
  getNewLimit,
  type CoachPlan,
  type GoalPath,
  type Idea,
} from "@/features/ai/coach/coach-plan";
import { GoalRoad } from "@/features/ai/coach/goal-road";
import { IdeaCard } from "@/features/ai/coach/idea-card";
import { formatMonthNames } from "@/features/ai/past-months";
import type { AiState } from "@/features/ai/use-ai-result";
import { saveUsualLimits } from "@/features/budgets/limit-data";
import { useUser } from "@/hooks/use-auth";
import { closeDialog } from "@/hooks/use-modal";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import type { AiResults } from "@/lib/ai";
import type { Category } from "@/lib/categories";
import { formatMonth } from "@/lib/dates";
import { formatCount } from "@/lib/text";

type SavingIdeasProps = {
  ai: AiState<AiResults["coach"]>;
  result: AiResults["coach"];
  plan: CoachPlan;
};

type NewLimit = { category: Category; amountInPaise: number };

// Only limits that get lower. One that is low enough already stays.
function getNewLimits(picked: { idea: Idea; saving: number }[]): NewLimit[] {
  return picked.flatMap(({ idea, saving }) => {
    const { category } = idea;
    const amountInPaise = getNewLimit(idea, saving);
    if (!category || amountInPaise === undefined) return [];
    const now = category.monthlyLimitInPaise;
    return now === null || now > amountInPaise
      ? [{ category, amountInPaise }]
      : [];
  });
}

export function SavingIdeas({ ai, result, plan }: SavingIdeasProps) {
  const { uid } = useUser();
  const { thisMonth } = useMonth();
  const save = useSave();
  const showToast = useToast();
  const [offIds, setOffIds] = useState<string[]>([]);
  const [isReviewing, setIsReviewing] = useState(false);

  const items = result.suggestions.flatMap(({ id, amount, title, text }) => {
    const idea = plan.ideas.find((idea) => idea.id === id);
    return idea ? [{ idea, title, text, saving: amount * 100 }] : [];
  });
  const picked = items.filter(({ idea }) => !offIds.includes(idea.id));
  const monthly = picked.reduce((sum, { saving }) => sum + saving, 0);
  const paths = getGoalPaths(plan.goals, monthly, thisMonth);
  const newLimits = getNewLimits(picked);

  function switchIdea(id: string, isOn: boolean) {
    setOffIds((ids) =>
      isOn ? ids.filter((offId) => offId !== id) : [...ids, id],
    );
  }

  function applyLimits() {
    const oldLimits = newLimits.map(({ category }) => ({
      categoryId: category.id,
      amountInPaise: category.monthlyLimitInPaise,
    }));
    save(
      saveUsualLimits(
        uid,
        newLimits.map(({ category, amountInPaise }) => ({
          categoryId: category.id,
          amountInPaise,
        })),
      ),
      "We couldn't save the limits",
    );
    showToast({
      message: `${formatCount(newLimits.length, "limit")} set for every month`,
      action: {
        label: "Undo",
        onSelect: () =>
          save(saveUsualLimits(uid, oldLimits), "We couldn't undo that change"),
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <GoalRoad paths={paths} />
      <AiWarning ai={ai} />
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {items.map(({ idea, title, text, saving }) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            title={title}
            text={text}
            saving={saving}
            isOn={!offIds.includes(idea.id)}
            onSwitch={(isOn) => switchIdea(idea.id, isOn)}
          />
        ))}
      </ul>
      <p className="text-sm text-muted">
        These are amounts you could save, not money you already have. They only
        count once you put them into a goal.
      </p>
      <AiNote
        ai={ai}
        basedOn={`your goals and your spending in ${formatMonthNames(plan.pastMonths)}`}
      />
      <ActionBar
        label="Review"
        disabled={picked.length === 0}
        onAction={() => setIsReviewing(true)}
      >
        {picked.length === 0 ? (
          "Nothing picked"
        ) : (
          <>
            Could save{" "}
            <strong className="font-semibold">
              <Amount paise={monthly} />
            </strong>{" "}
            a month
          </>
        )}
      </ActionBar>
      {isReviewing && (
        <ReviewDialog
          monthly={monthly}
          newLimits={newLimits}
          hasLeft={picked.some(({ idea }) => idea.type === "left")}
          paths={paths}
          onApply={applyLimits}
          onClose={() => setIsReviewing(false)}
        />
      )}
    </div>
  );
}

function ReviewDialog({
  monthly,
  newLimits,
  hasLeft,
  paths,
  onApply,
  onClose,
}: {
  monthly: number;
  newLimits: NewLimit[];
  hasLeft: boolean;
  paths: GoalPath[];
  onApply: () => void;
  onClose: () => void;
}) {
  const hasLimits = newLimits.length > 0;

  return (
    <Dialog title="Review your plan" onClose={onClose}>
      <DialogForm
        onSubmit={(event) => {
          event.preventDefault();
          closeDialog(event.currentTarget);
          if (hasLimits) onApply();
        }}
        footer={
          <>
            <CancelButton />
            <Button type="submit">
              {hasLimits
                ? `Set ${formatCount(newLimits.length, "limit")}`
                : "Got it"}
            </Button>
          </>
        }
      >
        <p>
          You could save{" "}
          <strong className="font-semibold">
            <Amount paise={monthly} />
          </strong>{" "}
          a month, or{" "}
          <strong className="font-semibold">
            <Amount paise={monthly * 12} />
          </strong>{" "}
          in a year.
        </p>
        <section>
          <h3 className="font-semibold">What changes in the app</h3>
          {hasLimits ? (
            <>
              <p className="text-sm text-muted">
                Your usual limit for every month. A month with its own limit
                keeps it.
              </p>
              <ul className="mt-1 divide-y divide-border tabular-nums">
                {newLimits.map(({ category, amountInPaise }) => (
                  <li
                    key={category.id}
                    className="flex justify-between gap-4 py-2.5"
                  >
                    <span className="min-w-0 wrap-anywhere font-medium">
                      {category.name}
                    </span>
                    <span className="text-right">
                      <span className="text-muted">
                        {category.monthlyLimitInPaise === null ? (
                          "No limit"
                        ) : (
                          <Amount paise={category.monthlyLimitInPaise} />
                        )}{" "}
                        →
                      </span>{" "}
                      <strong className="font-semibold">
                        <Amount paise={amountInPaise} />
                      </strong>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted">
              Nothing. Your limits already match these ideas.
            </p>
          )}
        </section>
        <section>
          <h3 className="font-semibold">What you do yourself</h3>
          <ul className="mt-1 divide-y divide-border tabular-nums">
            {paths
              .filter(({ extra }) => extra > 0)
              .map(({ goal, extra, readyMonth }) => (
                <li key={goal.id} className="py-2.5">
                  Put <Amount paise={extra} /> more a month into{" "}
                  <strong className="font-semibold">{goal.name}</strong>
                  {readyMonth && (
                    <span className="block text-sm text-muted">
                      Ready in {formatMonth(readyMonth)}
                    </span>
                  )}
                </li>
              ))}
          </ul>
          <p className="text-sm text-muted">
            {hasLeft && "Part of it is money you usually have left. "}
            No money is moved for you, and your goals stay as they are.
          </p>
        </section>
      </DialogForm>
    </Dialog>
  );
}
