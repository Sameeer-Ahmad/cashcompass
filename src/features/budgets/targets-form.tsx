import { useState, type SubmitEvent } from "react";
import { TargetFields } from "@/components/plan/target-fields";
import { Button } from "@/components/ui/button";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { closeDialog } from "@/hooks/use-modal";
import {
  getSuggestedTargets,
  getUnplanned,
  type PlanTargets,
} from "@/lib/plan";
import { isSuggested, readDraft, toDraft } from "@/lib/plan-draft";

type TargetsFormProps = {
  income: number;
  plan: PlanTargets | null;
  onSave: (plan: PlanTargets | null) => void;
  onClose: () => void;
};

export function TargetsForm({
  income,
  plan,
  onSave,
  onClose,
}: TargetsFormProps) {
  const [draft, setDraft] = useState(() =>
    toDraft(plan ?? getSuggestedTargets(income)),
  );
  const [showErrors, setShowErrors] = useState(false);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowErrors(true);
    const newPlan = readDraft(draft);
    if (!newPlan || getUnplanned(newPlan, income) < 0) return;
    onSave(isSuggested(newPlan, income) ? null : newPlan);
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title="Change your targets" onClose={onClose}>
      <DialogForm
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">Save targets</Button>
          </>
        }
      >
        <TargetFields
          income={income}
          draft={draft}
          onChange={setDraft}
          showErrors={showErrors}
        />
      </DialogForm>
    </Dialog>
  );
}
