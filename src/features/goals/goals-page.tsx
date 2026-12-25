import { Plus, Target } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { GoalCard } from "@/features/goals/goal-card";
import { GoalForm } from "@/features/goals/goal-form";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useDeposits } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { createItem, deleteItem, getNewId, updateItem } from "@/lib/firestore";
import { getGoalProgress, type Goal, type GoalDetails } from "@/lib/goals";

function GoalsPage() {
  const { uid } = useUser();
  const { today } = useMonth();
  const { categories, goals } = useUserData();
  const deposits = useDeposits();
  const { openNew } = useTransactionDialog();
  const save = useSave();
  const showToast = useToast();
  const [form, setForm] = useState<{ goal?: Goal; putIn: number }>();
  const [deleting, setDeleting] = useState<Goal>();
  const savingsCategories = categories.filter(
    ({ type, isArchived }) => type === "savings" && !isArchived,
  );

  function saveGoal(details: GoalDetails) {
    if (form?.goal)
      save(
        updateItem(uid, "goals", form.goal.id, details),
        "We couldn't save your changes",
      );
    else
      save(
        createItem(uid, "goals", getNewId(uid, "goals"), details),
        "We couldn't add that goal",
      );
    showToast({ message: form?.goal ? "Goal saved" : `${details.name} added` });
  }

  function deleteGoal({ id, ...details }: Goal) {
    save(deleteItem(uid, "goals", id), "We couldn't delete that goal");
    showToast({
      message: `${details.name} deleted`,
      action: {
        label: "Undo",
        onSelect: () =>
          save(
            createItem(uid, "goals", id, details),
            "We couldn't bring that goal back",
          ),
      },
    });
  }

  function renderContent() {
    if (goals.length === 0)
      return (
        <Card>
          <EmptyState
            icon={Target}
            title="What are you saving for?"
            description="Add a goal, and see how much to put away each month to reach it."
            action={
              <Button onClick={() => setForm({ putIn: 0 })}>Add goal</Button>
            }
          />
        </Card>
      );
    if (deposits.status === "error") return <TransactionsError />;
    if (deposits.status === "loading")
      return (
        <output className="grid gap-6 lg:grid-cols-2">
          <span className="sr-only">Loading your goals</span>
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </output>
      );

    const cards = goals
      .map((goal) => {
        const own = deposits.items
          .filter(({ goalId }) => goalId === goal.id)
          .toSorted((a, b) => b.date.localeCompare(a.date));
        return {
          goal,
          deposits: own,
          progress: getGoalProgress(goal, own, today),
        };
      })
      .toSorted(
        (a, b) =>
          Number(a.progress.state === "done") -
            Number(b.progress.state === "done") ||
          a.goal.endMonth.localeCompare(b.goal.endMonth) ||
          a.goal.name.localeCompare(b.goal.name),
      );

    return (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {cards.map(({ goal, deposits, progress }) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            deposits={deposits}
            progress={progress}
            onPutIn={() =>
              openNew({
                kind: "saved",
                amountInPaise: progress.leftThisMonth || undefined,
                categoryId: savingsCategories.find(
                  ({ id }) => id === goal.categoryId,
                )?.id,
                goalId: goal.id,
              })
            }
            onEdit={() =>
              setForm({
                goal,
                putIn: progress.saved - goal.startingAmountInPaise,
              })
            }
            onDelete={() => setDeleting(goal)}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Savings goals"
        description="Save a little every month for something you want, like a trip or a phone."
        action={
          goals.length > 0 && (
            <Button variant="secondary" onClick={() => setForm({ putIn: 0 })}>
              <Plus className="size-4" aria-hidden />
              Add goal
            </Button>
          )
        }
      />
      {renderContent()}
      {form && (
        <GoalForm
          {...form}
          onSave={saveGoal}
          onClose={() => setForm(undefined)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete"
          cancelLabel="Keep it"
          isDestructive
          onClose={() => setDeleting(undefined)}
          onConfirm={() => {
            deleteGoal(deleting);
          }}
        >
          The money you put in stays in your transactions as savings.
        </ConfirmDialog>
      )}
    </>
  );
}

export { GoalsPage as Component };
