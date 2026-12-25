import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useUserData } from "@/hooks/use-user-data";
import { getSpentByCategory } from "@/lib/limits";
import type { Transaction } from "@/lib/transactions";

const maxCategories = 5;

export function BiggestSpends({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const { categories } = useUserData();
  const spentByCategory = getSpentByCategory(transactions);
  const spends = categories
    .filter(({ type }) => type !== "savings")
    .map((category) => ({
      ...category,
      paise: spentByCategory.get(category.id) ?? 0,
    }))
    .filter(({ paise }) => paise > 0)
    .toSorted((a, b) => b.paise - a.paise)
    .slice(0, maxCategories);

  if (spends.length === 0)
    return <p className="text-muted">No spending yet.</p>;
  return (
    <ul className="grid grid-cols-1 gap-4">
      {spends.map(({ id, name, icon, type, paise }) => (
        <li key={id} className="flex items-center gap-3">
          <CategoryBadge name={icon} type={type} />
          <div className="min-w-0 flex-1">
            <div className="flex gap-2 text-sm">
              <span className="min-w-0 flex-1 wrap-anywhere font-medium">
                {name}
              </span>
              <span className="font-semibold tabular-nums">
                <Amount paise={paise} />
              </span>
            </div>
            <div className="mt-1.5">
              <ProgressBar
                fraction={paise / spends[0].paise}
                className="min-w-1 bg-brand"
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
