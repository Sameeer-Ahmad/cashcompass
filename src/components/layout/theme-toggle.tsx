import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useTheme } from "@/hooks/use-theme";

export function ThemeToggle() {
  const { theme, changeTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <IconButton
      label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      icon={isDark ? Moon : Sun}
      onClick={() => changeTheme(isDark ? "light" : "dark")}
    />
  );
}
