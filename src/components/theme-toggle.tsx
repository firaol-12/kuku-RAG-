"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { themeStore, toggleTheme } from "@/lib/theme";
import { IconButton } from "./ui";

export function ThemeToggle({ size }: { size?: "sm" | "md" }) {
  const pref = useSyncExternalStore(themeStore.subscribe, themeStore.getSnapshot, themeStore.getServerSnapshot);
  const isDark =
    pref === "dark" ||
    (pref === "system" && typeof window !== "undefined" && document.documentElement.classList.contains("dark"));

  return (
    <IconButton label={isDark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme} size={size}>
      {isDark ? <Sun className="size-[18px]" strokeWidth={1.75} /> : <Moon className="size-[18px]" strokeWidth={1.75} />}
    </IconButton>
  );
}
