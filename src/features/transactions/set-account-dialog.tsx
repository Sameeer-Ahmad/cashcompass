import { useState, type SubmitEvent } from "react";
import { AccountPicker } from "@/components/account-picker";
import { Button } from "@/components/ui/button";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useUserData } from "@/hooks/use-user-data";
import { isActive, type Account } from "@/lib/accounts";
import { formatDate } from "@/lib/dates";
import { formatCount } from "@/lib/text";
import type { Transaction } from "@/lib/transactions";

type SetAccountDialogProps = {
  transactions: Transaction[];
  onSave: (account: Account) => void;
  onClose: () => void;
};

export function SetAccountDialog({
  transactions,
  onSave,
  onClose,
}: SetAccountDialogProps) {
  const { accounts } = useUserData();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ account?: string }>({});
  const formRef = useFocusFirstError(errors);
  const hasIncome = transactions.some(({ type }) => type === "income");
  const choices = accounts.filter(
    (account) => isActive(account) && !(hasIncome && account.type === "card"),
  );
  const hidesCards = choices.length < accounts.filter(isActive).length;
  const account = choices.find(({ id }) => id === accountId);
  const earlierCount = account
    ? transactions.filter(({ date }) => date < account.openingDate).length
    : 0;

  function getHint() {
    if (!account && hidesCards)
      return "Credit cards aren't shown, because some of this is money you received.";
    if (!account)
      return transactions.length === 1
        ? "It will get the account you pick."
        : `All ${transactions.length} will get the account you pick.`;
    return earlierCount > 0
      ? `${earlierCount} of them are from before ${formatDate(account.openingDate)}, so they're already counted in the starting balance and won't change it.`
      : `The balance of ${account.name} changes with them.`;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({ account: account ? undefined : "Pick an account." });
    if (!account) return;
    onSave(account);
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title="Choose account" onClose={onClose}>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">Set account</Button>
          </>
        }
      >
        <AccountPicker
          label={`Which account are these ${formatCount(transactions.length, "transaction")} from?`}
          name="account"
          accounts={choices}
          value={accountId}
          error={errors.account}
          onChange={setAccountId}
        />
        <output className="text-xs text-muted">{getHint()}</output>
      </DialogForm>
    </Dialog>
  );
}
