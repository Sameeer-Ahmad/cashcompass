import { useState, type SubmitEvent } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { DateField } from "@/components/date-picker";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { CancelButton, Dialog, DialogForm } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useUserData } from "@/hooks/use-user-data";
import {
  accountColors,
  accountTypeNames,
  accountTypes,
  type Account,
  type AccountColor,
  type AccountDetails,
  type AccountType,
} from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { formatDate, getToday } from "@/lib/dates";
import {
  getOptionalAmount,
  getOptionalAmountError,
  paiseToText,
} from "@/lib/money";
import { maxNameLength } from "@/lib/text";

// firestore.rules checks the same limit.
const maxDescriptionLength = 200;

const usualColors: Record<AccountType, AccountColor> = {
  bank: "blue",
  cash: "green",
  wallet: "purple",
  card: "pink",
};

type Errors = { name?: string; amount?: string };

type AccountFormProps = {
  account?: Account;
  onSave: (details: AccountDetails) => void;
  onClose: () => void;
};

export function AccountForm({ account, onSave, onClose }: AccountFormProps) {
  const { profile, accounts } = useUserData();
  const today = getToday();
  const [type, setType] = useState<AccountType>(account?.type ?? "bank");
  const [name, setName] = useState(account?.name ?? "");
  const [amount, setAmount] = useState(
    account?.openingBalanceInPaise
      ? paiseToText(Math.abs(account.openingBalanceInPaise))
      : "",
  );
  const [openingDate, setOpeningDate] = useState(account?.openingDate ?? today);
  const [pickedColor, setPickedColor] = useState(account?.color);
  const [description, setDescription] = useState(account?.description ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useFocusFirstError(errors);

  const isCard = type === "card";
  const color = pickedColor ?? usualColors[type];
  const types = accountTypeNames.filter(
    (option) => !account || (option === "card") === (account.type === "card"),
  );

  function getNameError() {
    const newName = name.trim().toLowerCase();
    if (!newName) return "Enter a name.";
    const isTaken = accounts.some(
      (other) =>
        other.id !== account?.id && other.name.toLowerCase() === newName,
    );
    if (isTaken) return "You already have an account with this name.";
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Errors = {
      name: getNameError(),
      amount: getOptionalAmountError(amount),
    };
    setErrors(found);
    if (found.name || found.amount) return;

    const paise = getOptionalAmount(amount) ?? 0;
    onSave({
      name: name.trim(),
      type,
      openingBalanceInPaise: isCard ? 0 - paise : paise,
      openingDate,
      color,
      description: description.trim(),
      archivedOn: account?.archivedOn ?? null,
    });
    closeDialog(event.currentTarget);
  }

  return (
    <Dialog title={account ? "Edit account" : "Add account"} onClose={onClose}>
      <DialogForm
        ref={formRef}
        onSubmit={handleSubmit}
        footer={
          <>
            <CancelButton />
            <Button type="submit">
              {account ? "Save changes" : "Add account"}
            </Button>
          </>
        }
      >
        {types.length > 1 && (
          <ChoiceGroup
            label="What kind of account?"
            className={cn(
              "grid grid-cols-2",
              types.length === 3 ? "grid-cols-3" : "min-[25rem]:grid-cols-4",
            )}
          >
            {types.map((option) => (
              <Choice
                key={option}
                name="account-type"
                checked={option === type}
                onChange={() => setType(option)}
                className="flex-col gap-1.5 px-1 py-2.5"
              >
                <CategoryIcon name={accountTypes[option].icon} />
                {accountTypes[option].label}
              </Choice>
            ))}
          </ChoiceGroup>
        )}
        <TextField
          label="Name"
          hint="A name you know it by. Leave out account and card numbers."
          autoComplete="off"
          maxLength={maxNameLength}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <div className="grid gap-1.5">
          <div className="grid gap-x-3 gap-y-5 min-[25rem]:grid-cols-2">
            <AmountField
              label={isCard ? "How much did you owe?" : "How much was in it?"}
              placeholder="0"
              value={amount}
              onValueChange={setAmount}
              error={errors.amount}
            />
            <DateField
              label="At the start of"
              value={openingDate}
              latest={today}
              weekStart={profile.weekStart}
              onChange={setOpeningDate}
            />
          </div>
          <p className="text-sm text-muted">
            Transactions from {formatDate(openingDate)} on change the balance.
            Earlier ones are already counted in it.
          </p>
        </div>
        {isCard && profile.cardMode === "bill" && !account && (
          <p className="text-sm text-muted">
            What you buy with this card will count as spending right away, and
            paying the card won't. Your credit card setting changes to “Each
            purchase”.
          </p>
        )}
        <ChoiceGroup label="Colour">
          {Object.entries(accountColors).map(
            ([option, { label, dotClass }]) => (
              <Choice
                key={option}
                name="account-color"
                aria-label={label}
                checked={option === color}
                onChange={() => setPickedColor(option as AccountColor)}
                className="size-11 px-0"
              >
                <span className={cn("size-5 rounded-full", dotClass)} />
              </Choice>
            ),
          )}
        </ChoiceGroup>
        <TextField
          label="Description (optional)"
          autoComplete="off"
          maxLength={maxDescriptionLength}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </DialogForm>
    </Dialog>
  );
}
