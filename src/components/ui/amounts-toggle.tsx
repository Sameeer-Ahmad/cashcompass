import { Eye, EyeOff } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useAmounts } from "@/hooks/use-amounts";

export function AmountsToggle() {
  const { isHidden, toggle } = useAmounts();

  return (
    <IconButton
      label={isHidden ? "Show amounts" : "Hide amounts"}
      icon={isHidden ? EyeOff : Eye}
      onClick={toggle}
    />
  );
}
