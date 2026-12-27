import { useState } from "react";
import { PlanLines } from "@/components/plan/plan-lines";
import { TipList } from "@/components/plan/tip-list";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { TextLink } from "@/components/ui/text-link";
import { TargetsForm } from "@/features/budgets/targets-form";
import { useAddToMonth } from "@/hooks/use-add-to-month";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import type { Plan, PlanTargets, Tip } from "@/lib/plan";
import { updateProfile } from "@/lib/profile";

export function MyPlan({ plan, tips }: { plan?: Plan; tips: Tip[] }) {
  const { uid } = useUser();
  const { month, thisMonth } = useMonth();
  const { profile } = useUserData();
  const { addSalary } = useAddToMonth();
  const save = useSave();
  const showToast = useToast();
  const [isEditing, setIsEditing] = useState(false);

  function saveTargets(targets: PlanTargets | null) {
    const change = (plan: PlanTargets | null) =>
      save(updateProfile(uid, { plan }), "We couldn't save your targets");
    change(targets);
    showToast({
      message: targets ? "Targets saved" : "Using the suggested plan",
      action: { label: "Undo", onSelect: () => change(profile.plan) },
    });
  }

  if (!plan)
    return (
      <Card className="py-10 text-center">
        <h2 className="text-base font-semibold">Your plan needs an income</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">
          Add this month's salary, or save your usual monthly income in
          Settings. Then you'll see how much to spend and save.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Button onClick={addSalary}>Add salary</Button>
          <TextLink to="/settings">Open Settings</TextLink>
        </div>
      </Card>
    );

  const parts = Object.values(plan.parts).filter(
    ({ target, actual }) => target > 0 || actual > 0,
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <SectionTitle
          action={
            <Button variant="secondary" onClick={() => setIsEditing(true)}>
              Change
            </Button>
          }
        >
          {plan.isCustom ? "Your targets" : "Suggested targets"}
        </SectionTitle>
        <p className="mb-5 text-xs text-muted">
          Based on <Amount paise={plan.income} />,{" "}
          {plan.isFromIncome ? "what you received" : "your usual income"}. This
          is a general guide, not financial advice.
        </p>
        <PlanLines plan={plan} />
      </Card>
      <div className="flex min-w-0 flex-col gap-6 *:last:grow">
        {month === thisMonth && (
          <Card>
            <SectionTitle>What to do next</SectionTitle>
            <TipList tips={tips} />
          </Card>
        )}
        <Card>
          <SectionTitle>Inside your needs</SectionTitle>
          <table className="w-full text-sm tabular-nums">
            <thead className="text-right text-muted">
              <tr>
                <th scope="col" className="pb-2 text-left font-normal">
                  Part
                </th>
                <th scope="col" className="pb-2 font-normal">
                  Spent
                </th>
                <th scope="col" className="pb-2 pl-3 font-normal">
                  Suggested
                </th>
              </tr>
            </thead>
            <tbody>
              {parts.map(({ label, actual, target, isOver }) => (
                <tr key={label} className="border-t border-border text-right">
                  <th scope="row" className="py-2.5 text-left font-medium">
                    {label}
                    {isOver && (
                      <span className="block font-normal text-danger">
                        More than suggested
                      </span>
                    )}
                  </th>
                  <td
                    className={cn(
                      "py-2.5 pl-3 font-semibold",
                      isOver && "text-danger",
                    )}
                  >
                    <Amount paise={actual} />
                  </td>
                  <td className="py-2.5 pl-3 text-muted">
                    <Amount paise={target} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      {isEditing && (
        <TargetsForm
          income={plan.income}
          plan={profile.plan}
          onSave={saveTargets}
          onClose={() => setIsEditing(false)}
        />
      )}
    </div>
  );
}
