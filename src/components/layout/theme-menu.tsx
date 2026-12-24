import { Monitor, Moon, Sun } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { useTheme } from "@/hooks/use-theme";

const themes = {
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  system: { label: "System", icon: Monitor },
};

export function ThemeMenu() {
  const { theme, changeTheme } = useTheme();
  const { label, icon: Icon } = themes[theme];

  return (
    <Menu
      label={`Theme: ${label}`}
      trigger={<Icon className="size-5" aria-hidden />}
      items={[
        { ...themes.light, onSelect: () => changeTheme("light") },
        { ...themes.dark, onSelect: () => changeTheme("dark") },
        { ...themes.system, onSelect: () => changeTheme("system") },
      ]}
    />
  );
}
