"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type ThemeMode = "SYSTEM" | "LIGHT" | "DARK";
type Theme = "light" | "dark";

const KEY = "theme";
const listeners = new Set<() => void>();

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function readMode(): ThemeMode {
  const v = localStorage.getItem(KEY);
  return v === "dark" ? "DARK" : v === "light" ? "LIGHT" : "SYSTEM";
}

function apply() {
  const m = readMode();
  document.documentElement.classList.toggle("dark", m === "DARK" || (m === "SYSTEM" && media().matches));
}

/** Đổi giao diện sáng, tối hoặc theo máy, nhớ trên trình duyệt này. */
export function setThemeMode(mode: ThemeMode) {
  if (mode === "SYSTEM") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, mode === "DARK" ? "dark" : "light");
  apply();
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  const on = () => {
    apply();
    cb();
  };
  listeners.add(cb);
  media().addEventListener("change", on);
  window.addEventListener("storage", on);
  return () => {
    listeners.delete(cb);
    media().removeEventListener("change", on);
    window.removeEventListener("storage", on);
  };
}

const ThemeContext = createContext<{ theme: Theme; mode: ThemeMode; toggleTheme: () => void } | null>(null);

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
  const mode = useSyncExternalStore<ThemeMode>(subscribe, readMode, () => "SYSTEM");
  const value = useMemo(
    () => ({ theme, mode, toggleTheme: () => setThemeMode(theme === "dark" ? "LIGHT" : "DARK") }),
    [theme, mode],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme phải nằm trong ThemeProvider");
  return context;
}

/** Cỡ chữ và giảm chuyển động, nhớ trên máy để không giật khi tải trang. */
export function setDisplay({ fontSize, reduceMotion }: { fontSize: "S" | "M" | "L"; reduceMotion: boolean }) {
  localStorage.setItem("la-font", fontSize);
  localStorage.setItem("la-motion", reduceMotion ? "off" : "on");
  document.documentElement.dataset.font = fontSize;
  document.documentElement.dataset.motion = reduceMotion ? "off" : "on";
}
