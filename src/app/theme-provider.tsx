import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ThemeContext, type Theme } from "@/hooks/use-theme";

function isTheme(value?: string | null): value is Theme {
  return value === "light" || value === "dark";
}

const deviceDark = matchMedia("(prefers-color-scheme: dark)");

function watchDevice(onChange: () => void) {
  deviceDark.addEventListener("change", onChange);
  return () => deviceDark.removeEventListener("change", onChange);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // index.html already put the saved one here.
  const [picked, setPicked] = useState(() => {
    const { theme } = document.documentElement.dataset;
    return isTheme(theme) ? theme : undefined;
  });
  const isDeviceDark = useSyncExternalStore(
    watchDevice,
    () => deviceDark.matches,
  );
  // Follows the device until they pick one.
  const theme = picked ?? (isDeviceDark ? "dark" : "light");

  useEffect(() => {
    if (picked) document.documentElement.dataset.theme = picked;
  }, [picked]);

  useEffect(() => {
    function handleChangeInOtherTab(event: StorageEvent) {
      if (event.key === "theme" && isTheme(event.newValue))
        setPicked(event.newValue);
    }

    window.addEventListener("storage", handleChangeInOtherTab);
    return () => window.removeEventListener("storage", handleChangeInOtherTab);
  }, []);

  function changeTheme(newTheme: Theme) {
    setPicked(newTheme);
    try {
      localStorage.setItem("theme", newTheme);
    } catch {
      // The browser blocks storage, so the choice lasts until the next reload.
    }
  }

  return <ThemeContext value={{ theme, changeTheme }}>{children}</ThemeContext>;
}
