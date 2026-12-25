"use client";

import { IconBtn } from "@/components/kit";
import { useTheme } from "@/providers/ThemeProvider";
import { Moon, Sun } from "lucide-react";

export function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  return (
    <IconBtn icon={dark ? Sun : Moon} label={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"} onClick={toggleTheme} />
  );
}
