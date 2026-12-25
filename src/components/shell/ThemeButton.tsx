"use client";

import { IconBtn } from "@/components/kit";
import { useSettings } from "@/hooks/useLearn";
import { useTheme } from "@/providers/ThemeProvider";
import { useAuthStore } from "@/stores/useAuthStore";
import { Moon, Sun } from "lucide-react";

export function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  const { save } = useSettings();
  const dark = theme === "dark";
  return (
    <IconBtn
      icon={dark ? Sun : Moon}
      label={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}
      onClick={() => {
        toggleTheme();
        if (useAuthStore.getState().isAuthenticated) save.mutate({ display: { theme: dark ? "LIGHT" : "DARK" } });
      }}
    />
  );
}
