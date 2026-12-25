"use client";

import { useSettings } from "@/hooks/useLearn";
import { setAccent } from "@/lib/speech";
import { useEffect } from "react";
import { setDisplay, setThemeMode } from "./ThemeProvider";

/** Đưa cài đặt hiển thị của tài khoản vào trang, trên mọi thiết bị đã đăng nhập. */
export function DisplaySync() {
  const { settings, query } = useSettings();
  const ready = !!query.data;
  const { theme, fontSize, reduceMotion } = settings.display;
  const { accent } = settings.learning;
  useEffect(() => {
    // "Theo máy" là giá trị mặc định, không đè lựa chọn riêng của trình duyệt này
    if (ready && theme !== "SYSTEM") setThemeMode(theme);
  }, [ready, theme]);
  useEffect(() => {
    if (ready) setDisplay({ fontSize, reduceMotion });
  }, [ready, fontSize, reduceMotion]);
  useEffect(() => {
    if (ready) setAccent(accent);
  }, [ready, accent]);
  return null;
}
