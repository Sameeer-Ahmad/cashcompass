import { useEffect, useState, type ReactNode } from "react";
import { ThemeContext, type Theme } from "@/hooks/use-theme";

function toTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(() =>
    toTheme(document.documentElement.dataset.theme),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    function handleChangeInOtherTab(event: StorageEvent) {
      if (event.key === "theme") setTheme(toTheme(event.newValue));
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
