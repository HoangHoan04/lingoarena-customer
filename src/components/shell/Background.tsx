"use client";

import { useOnline } from "@/hooks/useOnline";
import { useHome } from "@/hooks/useLearn";
import { usePathname, useRouter } from "@/i18n/routing";
import { applyAppIcon } from "@/lib/app-icon";
import { resolveApiBaseUrl } from "@/lib/auth";
import { flushOutbox } from "@/lib/exercise/outbox";
import { autoOn, onWifi, saveDue, saveUnit } from "@/lib/offline";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

/** Service worker và phiên đăng nhập cho thông báo đẩy. Gắn một lần cho cả ứng dụng. */
export function Worker() {
  const token = useAuthStore((s) => s.token);
  useEffect(() => {
    applyAppIcon();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!("caches" in window)) return;
    if (token && "Notification" in window && Notification.permission === "granted")
      void caches
        .open("la-auth")
        .then((c) => c.put("/auth", new Response(JSON.stringify({ api: resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL), token }))))
        .catch(() => undefined);
    else if (!token) void caches.delete("la-auth").catch(() => undefined);
  }, [token]);
  return null;
}

/** Việc chạy ngầm ở khung người học: gửi bài chờ, mở màn báo kết quả tuần, tự lưu bài để xem offline. */
export function Background() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const online = useOnline();
  const path = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const { data: home } = useHome();

  useEffect(() => {
    if (!authed || !online) return;
    void flushOutbox().then((done) => {
      if (!done.length) return;
      toast(`Đã gửi ${done.length} bài làm lúc mất mạng.`, "success");
      void qc.invalidateQueries({ queryKey: ["learn"] });
    });
  }, [authed, online, qc, toast]);

  const to = home?.notices?.streakLost ? "/streak/lost" : home?.notices?.leagueResult ? "/league/result" : null;
  useEffect(() => {
    // Mỗi màn chỉ tự mở một lần trong phiên, và chỉ khi người học đang ở trang Học
    if (!to || path !== "/learn" || sessionStorage.getItem(`la-seen:${to}`)) return;
    sessionStorage.setItem(`la-seen:${to}`, "1");
    router.push(to);
  }, [to, path, router]);

  const unit = home?.course?.currentUnit;
  const unitId = unit?.id;
  const unitName = unit ? `Đơn vị ${unit.order}: ${unit.title}` : "";
  useEffect(() => {
    if (!authed || !online || !unitId || path !== "/learn" || !autoOn() || !onWifi()) return;
    const day = `${new Date().toDateString()}|${unitId}`;
    if (localStorage.getItem("la-packs-day") === day) return;
    const t = setTimeout(() => {
      localStorage.setItem("la-packs-day", day);
      void saveUnit(unitId, unitName).catch(() => undefined);
      void saveDue().catch(() => undefined);
    }, 4000);
    return () => clearTimeout(t);
  }, [authed, online, unitId, unitName, path]);
  return null;
}
