import { IconBadge } from "@/components/ui/icon-badge";
import { accountColors, accountTypes, type Account } from "@/lib/accounts";
import { categoryIcons } from "@/lib/category-icons";

export function AccountBadge({
  account: { type, color },
}: {
  account: Pick<Account, "type" | "color">;
}) {
  return (
    <IconBadge
      icon={categoryIcons[accountTypes[type].icon]}
      className={accountColors[color].badgeClass}
    />
  );
}
