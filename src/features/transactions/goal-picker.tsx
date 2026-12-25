import { useState } from "react";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { useDeposits } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { getToday } from "@/lib/dates";
import { getGoalProgress, type Goal } from "@/lib/goals";

type GoalPickerProps = {
  value: string | null;
  onChange: (goal?: Goal) => void;
};

export function GoalPicker({ value, onChange }: GoalPickerProps) {
  const { goals } = useUserData();
  const deposits = useDeposits();
  // A full goal is only offered while it's already picked.
  const [firstValue] = useState(value);

  const openGoals = goals.filter((goal) => {
    if (goal.id === firstValue || deposits.status !== "ready") return true;
    const own = deposits.items.filter(({ goalId }) => goalId === goal.id);
    return getGoalProgress(goal, own, getToday()).state !== "done";
  });
  if (openGoals.length === 0) return null;

  return (
    <ChoiceGroup label="Is it for a goal?">
      <Choice
        name="goal"
        checked={!openGoals.some(({ id }) => id === value)}
        onChange={() => onChange(undefined)}
      >
        No goal
      </Choice>
      {openGoals.map((goal) => (
        <Choice
          key={goal.id}
          name="goal"
          checked={goal.id === value}
          onChange={() => onChange(goal)}
          className="wrap-anywhere"
        >
          {goal.name}
        </Choice>
      ))}
    </ChoiceGroup>
  );
}
