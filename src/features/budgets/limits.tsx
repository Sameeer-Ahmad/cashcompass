import { Copy, Plus } from "lucide-react";
import { useState } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionTitle } from "@/components/ui/section-title";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { TextLink } from "@/components/ui/text-link";
import {
  saveMonthLimits,
  saveUsualLimits,
  type LimitChange,
} from "@/features/budgets/limit-data";
import { LimitForm } from "@/features/budgets/limit-form";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import { addMonths, formatMonthName } from "@/lib/dates";
import {
  getLimit,
  type CategorySpend,
  type LimitStatus,
  type MonthLimit,
} from "@/lib/limits";
import { getSuggestedLimits, type Plan } from "@/lib/plan";

const barColors: Record<LimitStatus, string> = {
  none: "bg-brand",
  onTrack: "bg-brand",
  near: "bg-warning",
  over: "bg-danger",
};

type LimitsProps = {
  spends: CategorySpend[];
  monthLimits: MonthLimit[];
  plan?: Plan;
};

export function Limits({ spends, monthLimits, plan }: LimitsProps) {
  const { uid } = useUser();
  const { month } = useMonth();
  const { categories } = useUserData();
  const save = useSave();
  const showToast = useToast();
  const [showsAll, setShowsAll] = useState(false);
  const [editing, setEditing] = useState<CategorySpend>();
  // A category stays in the list after its limit is removed.
  const [touchedIds, setTouchedIds] = useState<string[]>([]);

  const active = spends.filter(
    ({ category, spent, limit }) =>
      !category.isArchived || spent !== 0 || limit !== null,
  );
  const listed = active.filter(
    ({ category, spent, limit }) =>
      showsAll ||
      limit !== null ||
      spent !== 0 ||
      touchedIds.includes(category.id),
  );
  const hiddenCount = active.length - listed.length;
  const limited = spends.filter(({ limit }) => limit !== null);
  const totalSpent = limited.reduce((sum, { spent }) => sum + spent, 0);
  const totalLimit = limited.reduce((sum, { limit }) => sum + (limit ?? 0), 0);

  const lastMonth = addMonths(month, -1);
  const copies = categories
    .filter(({ type, isArchived }) => type !== "savings" && !isArchived)
    .map((category) => ({
      categoryId: category.id,
      amountInPaise: getLimit(category, lastMonth, monthLimits),
      now: getLimit(category, month, monthLimits),
    }))
    .filter(({ amountInPaise, now }) => amountInPaise && amountInPaise !== now);

  const suggestions = plan
    ? getSuggestedLimits(plan).filter(({ categoryId }) =>
        active.some(
          ({ category }) => category.id === categoryId && !category.isArchived,
        ),
      )
    : [];

  function getStored(categoryId: string): LimitChange {
    const stored = monthLimits.find(
      (limit) => limit.month === month && limit.categoryId === categoryId,
    );
    return { categoryId, amountInPaise: stored?.amountInPaise };
  }

  function changeMonthLimits(changes: LimitChange[], message: string) {
    const before = changes.map(({ categoryId }) => getStored(categoryId));
    save(saveMonthLimits(uid, month, changes), "We couldn't save that limit");
    showToast({
      message,
      action: {
        label: "Undo",
        onSelect: () =>
          save(
            saveMonthLimits(uid, month, before),
            "We couldn't undo that change",
          ),
      },
    });
  }

  function saveLimit({ category }: CategorySpend, amount: number | null) {
    setTouchedIds((ids) => [...ids, category.id]);
    const isUsual = amount === category.monthlyLimitInPaise;
    changeMonthLimits(
      [
        {
          categoryId: category.id,
          amountInPaise: isUsual ? undefined : amount,
        },
      ],
      amount === null
        ? `No limit for ${category.name} in ${formatMonthName(month)}`
        : `${category.name} limit saved for ${formatMonthName(month)}`,
    );
  }

  function saveSuggestions() {
    const before = suggestions.map(({ categoryId }) => ({
      categoryId,
      amountInPaise: categories.find(({ id }) => id === categoryId)
        ?.monthlyLimitInPaise,
    }));
    save(saveUsualLimits(uid, suggestions), "We couldn't save those limits");
    showToast({
      message: "Suggested limits saved for every month",
      action: {
        label: "Undo",
        onSelect: () =>
          save(saveUsualLimits(uid, before), "We couldn't undo that change"),
      },
    });
  }

  return (
    <Sheet>
      <SheetSection>
        <SectionTitle
          action={
            <TextLink to="/settings/categories">Edit categories</TextLink>
          }
        >
          Category limits
        </SectionTitle>
        {limited.length > 0 ? (
          <div className="grid gap-2 tabular-nums">
            <p>
              <span className="text-2xl font-bold tracking-tight proportional-nums">
                <Amount paise={totalSpent} />
              </span>{" "}
              <span className="text-muted">
                spent of <Amount paise={totalLimit} />, in{" "}
                {limited.length === 1
                  ? "the category"
                  : `the ${limited.length} categories`}{" "}
                with a limit
              </span>
            </p>
            <ProgressBar
              fraction={totalSpent / totalLimit}
              className={totalSpent > totalLimit ? "bg-danger" : "bg-brand"}
            />
          </div>
        ) : (
          <p className="text-muted">
            Set a limit for a category to see how much of it is left.
          </p>
        )}
        {(copies.length > 0 ||
          (limited.length === 0 && suggestions.length > 0)) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {copies.length > 0 && (
              <Button
                variant="secondary"
                onClick={() =>
                  changeMonthLimits(
                    copies.map(({ categoryId, amountInPaise }) => ({
                      categoryId,
                      amountInPaise,
                    })),
                    `Limits copied from ${formatMonthName(lastMonth)}`,
                  )
                }
              >
                <Copy className="size-4" aria-hidden />
                Copy from {formatMonthName(lastMonth)}
              </Button>
            )}
            {limited.length === 0 && suggestions.length > 0 && (
              <Button variant="secondary" onClick={saveSuggestions}>
                Use suggested limits
              </Button>
            )}
          </div>
        )}
      </SheetSection>
      <SheetSection>
        <ul className="-mx-2">
          {listed.map((spend) => (
            <LimitRow
              key={spend.category.id}
              spend={spend}
              onEdit={() => setEditing(spend)}
            />
          ))}
        </ul>
        {hiddenCount > 0 && (
          <Button
            variant="secondary"
            onClick={() => setShowsAll(true)}
            className="mt-3"
          >
            <Plus className="size-4" aria-hidden />
            Set a limit on {hiddenCount} more{" "}
            {hiddenCount === 1 ? "category" : "categories"}
          </Button>
        )}
      </SheetSection>
      {editing && (
        <LimitForm
          spend={editing}
          month={month}
          onSave={(amount) => saveLimit(editing, amount)}
          onClose={() => setEditing(undefined)}
        />
      )}
    </Sheet>
  );
}

function LimitRow({
  spend: { category, spent, limit, status },
  onEdit,
}: {
  spend: CategorySpend;
  onEdit: () => void;
}) {
  const left = (limit ?? 0) - spent;

  return (
    <li>
      <button
        type="button"
        onClick={onEdit}
        className="grid min-h-16 w-full cursor-pointer gap-2 rounded-lg px-2 py-3 text-left tabular-nums hover:bg-foreground/5"
      >
        <span className="flex items-center gap-3">
          <CategoryBadge name={category.icon} type={category.type} />
          <span className="min-w-0 flex-1 wrap-anywhere font-medium">
            {category.name}
          </span>
          <span className="text-right text-sm">
            <span className="font-semibold">
              <Amount paise={spent} />
            </span>
            {limit !== null && (
              <span className="text-muted">
                {" "}
                of <Amount paise={limit} />
              </span>
            )}
          </span>
        </span>
        {limit === null ? (
          <span className="pl-13 text-sm font-semibold text-link">
            Set a limit
          </span>
        ) : (
          <span className="block pl-13">
            <ProgressBar
              fraction={spent / limit}
              className={barColors[status]}
            />
            <span
              className={cn(
                "mt-1 block text-sm text-muted",
                status === "over" && "font-semibold text-danger",
                status === "near" && "font-semibold text-warning",
              )}
            >
              <Amount paise={Math.abs(left)} /> {left < 0 ? "over" : "left"}
              {status === "near" && ", nearly used up"}
            </span>
          </span>
        )}
      </button>
    </li>
  );
}
