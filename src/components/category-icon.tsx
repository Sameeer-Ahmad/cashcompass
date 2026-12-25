import { Package } from "lucide-react";
import { IconBadge } from "@/components/ui/icon-badge";
import { categoryTypes, type CategoryType } from "@/lib/categories";
import { categoryIcons } from "@/lib/category-icons";

type CategoryBadgeProps = { name?: string; type?: CategoryType | "income" };

export function CategoryIcon({ name }: { name?: string }) {
  const Icon = (name && categoryIcons[name]) || Package;
  return <Icon className="size-5 shrink-0" aria-hidden />;
}

// The icon in the colour its type has in the charts.
export function CategoryBadge({ name, type }: CategoryBadgeProps) {
  function getColor() {
    if (type === "income") return "bg-success/15 text-success";
    return type ? categoryTypes[type].badgeClass : "bg-border text-muted";
  }

  return (
    <IconBadge
      icon={(name && categoryIcons[name]) || Package}
      className={getColor()}
    />
  );
}
