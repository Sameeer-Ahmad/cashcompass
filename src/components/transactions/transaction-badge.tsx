import { ArrowLeftRight } from "lucide-react";
import { CategoryBadge } from "@/components/category-icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { useUserData } from "@/hooks/use-user-data";
import {
  incomeSources,
  type IncomeSource,
  type TransactionDetails,
} from "@/lib/transactions";

type TransactionBadgeProps = {
  transaction: Pick<TransactionDetails, "type"> & {
    source?: IncomeSource;
    categoryId?: string;
  };
};

export function TransactionBadge({ transaction }: TransactionBadgeProps) {
  const { categories } = useUserData();
  const { type, source, categoryId } = transaction;

  if (type === "transfer")
    return (
      <IconBadge
        icon={ArrowLeftRight}
        className="bg-foreground/10 text-foreground"
      />
    );
  if (source)
    return <CategoryBadge name={incomeSources[source].icon} type="income" />;
  const category = categories.find(({ id }) => id === categoryId);
  return <CategoryBadge name={category?.icon} type={category?.type} />;
}
