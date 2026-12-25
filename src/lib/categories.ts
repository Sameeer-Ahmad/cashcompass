export type CategoryType = "bills" | "needs" | "wants" | "savings";

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  order: number;
  isArchived: boolean;
  // Used in every month that has no limit of its own.
  monthlyLimitInPaise: number | null;
};

export const categoryTypes: Record<
  CategoryType,
  {
    label: string;
    description: string;
    dotClass: string;
    strokeClass: string;
    badgeClass: string;
  }
> = {
  bills: {
    label: "Bills",
    description: "Fixed bills you pay every month.",
    dotClass: "bg-chart-bills",
    strokeClass: "stroke-chart-bills",
    badgeClass: "bg-chart-bills/15 text-chart-bills",
  },
  needs: {
    label: "Daily needs",
    description: "Everyday things you can't do without.",
    dotClass: "bg-chart-needs",
    strokeClass: "stroke-chart-needs",
    badgeClass: "bg-chart-needs/15 text-chart-needs",
  },
  wants: {
    label: "Wants",
    description: "Nice to have, and the easiest place to cut back.",
    dotClass: "bg-chart-wants",
    strokeClass: "stroke-chart-wants",
    badgeClass: "bg-chart-wants/15 text-chart-wants",
  },
  savings: {
    label: "Savings",
    description: "Money you put away. It isn't counted as spending.",
    dotClass: "bg-chart-savings",
    strokeClass: "stroke-chart-savings",
    badgeClass: "bg-chart-savings/15 text-chart-savings",
  },
};

export const categoryTypeNames = Object.keys(categoryTypes) as CategoryType[];

export const cardBillCategoryId = "credit-card-bill";

// The app relies on these, so they keep their type and can't be deleted.
export const fixedCategoryIds = [
  cardBillCategoryId,
  "investments",
  "emergency-fund",
  "other-savings",
];
