import { ArrowDown, ArrowUp } from "lucide-react";
import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { useUserData } from "@/hooks/use-user-data";
import { formatShortDate } from "@/lib/dates";
import { getCategoryChanges, type CategoryChange } from "@/lib/reports";
import type { Transaction } from "@/lib/transactions";

type CategoryChangesProps = {
  now: Transaction[];
  before: Transaction[];
  comparedUntil?: string;
};

export function CategoryChanges({
  now,
  before,
  comparedUntil,
}: CategoryChangesProps) {
  const { categories } = useUserData();
  const { more, less } = getCategoryChanges(now, before, categories);

  if (before.length === 0)
    return (
      <p className="text-muted">There's nothing before this to compare with.</p>
    );
  if (more.length + less.length === 0)
    return <p className="text-muted">You spent about the same as before.</p>;

  return (
    <div className="grid grid-cols-1 gap-5">
      {comparedUntil && (
        <p className="text-sm text-muted">
          Counted up to {formatShortDate(comparedUntil)}, to be fair.
        </p>
      )}
      <div className="grid grid-cols-1 gap-x-12 gap-y-5 lg:auto-cols-fr lg:grid-flow-col">
        <ChangeList title="You spent more on" changes={more} />
        <ChangeList title="You spent less on" changes={less} />
      </div>
    </div>
  );
}

function ChangeList({
  title,
  changes,
}: {
  title: string;
  changes: CategoryChange[];
}) {
  if (changes.length === 0) return null;

  return (
    <div className="min-w-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 divide-y divide-border tabular-nums">
        {changes.map(({ category, difference }) => {
          const Icon = difference > 0 ? ArrowUp : ArrowDown;
          return (
            <li key={category.id} className="flex items-center gap-3 py-2.5">
              <CategoryBadge name={category.icon} type={category.type} />
              <span className="min-w-0 flex-1 wrap-anywhere font-medium">
                {category.name}
              </span>
              <Icon className="size-4 text-muted" aria-hidden />
              <span className="font-semibold">
                <Amount paise={Math.abs(difference)} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
