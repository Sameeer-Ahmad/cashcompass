import { useState, type SubmitEvent } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import { CancelButton, DialogForm } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { useFocusFirstError } from "@/hooks/use-focus-first-error";
import { closeDialog } from "@/hooks/use-modal";
import { useUserData } from "@/hooks/use-user-data";
import {
  categoryTypeNames,
  categoryTypes,
  fixedCategoryIds,
  type Category,
} from "@/lib/categories";
import { categoryIcons } from "@/lib/category-icons";
import {
  getOptionalAmount,
  getOptionalAmountError,
  paiseToText,
} from "@/lib/money";
import { maxNameLength } from "@/lib/text";

export type CategoryDetails = Pick<
  Category,
  "name" | "type" | "icon" | "monthlyLimitInPaise"
>;

type CategoryFormProps = {
  category?: Category;
  onSave: (details: CategoryDetails) => void;
};

export function CategoryForm({ category, onSave }: CategoryFormProps) {
  const { categories } = useUserData();
  const [type, setType] = useState(category?.type ?? "wants");
  const [icon, setIcon] = useState(category?.icon ?? "package");
  const [limit, setLimit] = useState(
    category?.monthlyLimitInPaise
      ? paiseToText(category.monthlyLimitInPaise)
      : "",
  );
  const [errors, setErrors] = useState<{ name?: string; limit?: string }>({});
  const formRef = useFocusFirstError(errors);
  const isFixed = category && fixedCategoryIds.includes(category.id);

  function getTypeHint() {
    if (isFixed)
      return "CashCompass needs this category, so its type is fixed.";
    if (category && type !== category.type)
      return "Past months will count it under the new type too.";
    return categoryTypes[type].description;
  }

  function getNameError(name: string) {
    if (!name) return "Enter a name.";
    const sameName = categories.find(
      (other) =>
        other.id !== category?.id &&
        other.name.toLowerCase() === name.toLowerCase(),
    );
    if (sameName?.isArchived)
      return "You have an archived category with this name. Restore it instead.";
    if (sameName) return "You already have a category with this name.";
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const hasLimit = type !== "savings";
    const found = {
      name: getNameError(name),
      limit: hasLimit ? getOptionalAmountError(limit) : undefined,
    };
    setErrors(found);
    if (found.name || found.limit) return;

    const monthlyLimitInPaise = hasLimit
      ? (getOptionalAmount(limit) ?? null)
      : null;
    onSave({ name, type, icon, monthlyLimitInPaise });
    closeDialog(event.currentTarget);
  }

  return (
    <DialogForm
      ref={formRef}
      onSubmit={handleSubmit}
      footer={
        <>
          <CancelButton />
          <Button type="submit">
            {category ? "Save changes" : "Add category"}
          </Button>
        </>
      }
    >
      <TextField
        label="Name"
        name="name"
        autoComplete="off"
        maxLength={maxNameLength}
        defaultValue={category?.name}
        error={errors.name}
      />
      <ChoiceGroup
        label="Type"
        hint={getTypeHint()}
        className="grid grid-cols-2"
      >
        {categoryTypeNames.map((option) => (
          <Choice
            key={option}
            name="type"
            checked={option === type}
            disabled={isFixed && option !== type}
            onChange={() => setType(option)}
          >
            {categoryTypes[option].label}
          </Choice>
        ))}
      </ChoiceGroup>
      {type !== "savings" && (
        <AmountField
          label="Monthly limit (optional)"
          hint="Used in every month where you haven't set a different one."
          value={limit}
          onValueChange={setLimit}
          error={errors.limit}
        />
      )}
      <ChoiceGroup label="Icon" className="grid grid-cols-6 sm:grid-cols-8">
        {Object.keys(categoryIcons).map((option) => (
          <Choice
            key={option}
            name="icon"
            aria-label={option.replace("-", " ")}
            checked={option === icon}
            onChange={() => setIcon(option)}
            className="px-0"
          >
            <CategoryIcon name={option} />
          </Choice>
        ))}
      </ChoiceGroup>
    </DialogForm>
  );
}
