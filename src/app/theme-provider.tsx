import { useEffect, useState, type ReactNode } from "react";
import { ThemeContext, type Theme } from "@/hooks/use-theme";

function isTheme(value?: string | null): value is Theme {
  return value === "light" || value === "dark";
}

// Follows the device until they pick one.
function getFirstTheme(): Theme {
  const { theme } = document.documentElement.dataset;
  if (isTheme(theme)) return theme;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(getFirstTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    function handleChangeInOtherTab(event: StorageEvent) {
      if (event.key === "theme" && isTheme(event.newValue))
        setTheme(event.newValue);
    }

    window.addEventListener("storage", handleChangeInOtherTab);
    return () => window.removeEventListener("storage", handleChangeInOtherTab);
  }, []);

  function changeTheme(newTheme: Theme) {
    setTheme(newTheme);
    try {
      localStorage.setItem("theme", newTheme);
    } catch {
      // The browser blocks storage, so the choice lasts until the next reload.
    }
  }

  return <ThemeContext value={{ theme, changeTheme }}>{children}</ThemeContext>;
}
