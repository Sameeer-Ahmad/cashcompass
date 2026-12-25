import { useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/choice";
import {
  categoryTypeNames,
  categoryTypes,
  type Category,
} from "@/lib/categories";
import type { Transaction } from "@/lib/transactions";

const shortListLength = 8;

// Offered first until we know what someone uses most.
const commonCategoryIds = [
  "groceries",
  "food",
  "eating-out",
  "transport",
  "shopping",
  "rent",
  "mobile",
  "health",
];

function getShortList(
  categories: Category[],
  recentTransactions: Transaction[],
  selectedId: string,
) {
  const uses = new Map<string, number>();
  for (const transaction of recentTransactions)
    if (transaction.type === "expense")
      uses.set(
        transaction.categoryId,
        (uses.get(transaction.categoryId) ?? 0) + 1,
      );

  function getRank({ id }: Category) {
    if (id === selectedId) return Infinity;
    const commonIndex = commonCategoryIds.indexOf(id);
    const commonRank = commonIndex === -1 ? 0 : 1 / (commonIndex + 2);
    return (uses.get(id) ?? 0) + commonRank;
  }

  return categories
    .toSorted((a, b) => getRank(b) - getRank(a))
    .slice(0, shortListLength);
}

type CategoryPickerProps = {
  label: string;
  categories: Category[];
  recentTransactions: Transaction[];
  value: string;
  error?: string;
  onChange: (id: string) => void;
};

export function CategoryPicker({
  label,
  categories,
  recentTransactions,
  value,
  error,
  onChange,
}: CategoryPickerProps) {
  // Worked out once, so the choices don't move while someone is adding.
  const [shortList] = useState(() =>
    getShortList(categories, recentTransactions, value),
  );
  const [showAll, setShowAll] = useState(false);

  function renderChoices(list: Category[]) {
    return (
      <div className="grid w-full grid-cols-3 gap-2 min-[25rem]:grid-cols-4">
        {list.map(({ id, name, icon }) => (
          <Choice
            key={id}
            name="category"
            value={id}
            checked={id === value}
            onChange={() => onChange(id)}
            className="flex-col justify-start gap-1.5 px-1 py-2.5 text-xs"
          >
            <CategoryIcon name={icon} />
            <span className="line-clamp-2 w-full wrap-break-word">{name}</span>
          </Choice>
        ))}
      </div>
    );
  }

  return (
    <ChoiceGroup label={label} error={error}>
      {showAll ? (
        categoryTypeNames.map((type) => {
          const group = categories.filter((category) => category.type === type);
          if (group.length === 0) return null;
          return (
            <div key={type} className="grid w-full gap-1.5">
              <p className="text-sm text-muted">{categoryTypes[type].label}</p>
              {renderChoices(group)}
            </div>
          );
        })
      ) : (
        <>
          {renderChoices(shortList)}
          {categories.length > shortList.length && (
            <Button
              variant="link"
              onClick={() => setShowAll(true)}
              className="px-0"
            >
              Show all {categories.length} categories
            </Button>
          )}
        </>
      )}
    </ChoiceGroup>
  );
}
