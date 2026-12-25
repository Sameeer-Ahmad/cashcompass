import { CategoryIcon } from "@/components/category-icon";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { accountTypes, type Account } from "@/lib/accounts";
import { formatDate } from "@/lib/dates";

type AccountPickerProps = {
  label: string;
  name: string;
  accounts: Account[];
  value: string | null;
  // Without it, an account has to be picked.
  noneLabel?: string;
  hint?: string;
  error?: string;
  // Says so when this day is before the account's opening balance.
  date?: string;
  onChange: (id: string | null) => void;
};

export function AccountPicker({
  label,
  name,
  accounts,
  value,
  noneLabel,
  hint,
  error,
  date,
  onChange,
}: AccountPickerProps) {
  const picked = accounts.find(({ id }) => id === value);
  const isBeforeOpening = picked && date && date < picked.openingDate;

  return (
    <ChoiceGroup
      label={label}
      error={error}
      hint={
        isBeforeOpening
          ? `${picked.name} starts on ${formatDate(picked.openingDate)}, so this is already counted in its starting balance.`
          : hint
      }
    >
      {noneLabel && (
        <Choice name={name} checked={!picked} onChange={() => onChange(null)}>
          {noneLabel}
        </Choice>
      )}
      {accounts.map((account) => (
        <Choice
          key={account.id}
          name={name}
          checked={account.id === value}
          onChange={() => onChange(account.id)}
          className="wrap-anywhere"
        >
          <CategoryIcon name={accountTypes[account.type].icon} />
          {account.name}
        </Choice>
      ))}
    </ChoiceGroup>
  );
}
