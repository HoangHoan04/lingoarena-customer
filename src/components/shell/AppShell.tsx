"use client";

import { Av, Btn, IconBtn, Logo, useMounted } from "@/components/kit";
import { useAppConfig, useHome } from "@/hooks/useLearn";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import { Flame, Gem, Languages, Search } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { AssistantWidget } from "@/components/assistant/Widget";
import { useTranslateDialog } from "@/components/assistant/store";
import { TranslateDialog } from "@/components/assistant/Translate";
import { Background } from "./Background";
import { Bell } from "./Bell";
import { CourseSwitch } from "./CourseSwitch";
import { InstallInvite } from "./InstallInvite";
import { activeNav, NAV } from "./nav";
import { SearchDialog, useSearchDialog } from "./SearchDialog";

function Stats() {
  const { data } = useHome();
  if (!data) return null;
  return (
    <>
      <Link
        href="/streak"
        aria-label={`Chuỗi ${data.streak.current} ngày`}
        className="flex items-center gap-1.5 no-underline text-ink font-bold text-[15px] h-11 px-2 rounded-[12px] hover:bg-ground"
      >
        <Flame size={20} className={data.streak.studiedToday ? "text-amber" : "text-ink-3"} aria-hidden />
        {data.streak.current}
        <span className="font-medium text-ink-3 text-[13px] hidden xl:inline">ngày</span>
      </Link>
      <Link
        href="/shop"
        aria-label={`${data.gems} đá quý`}
        className="flex items-center gap-1.5 no-underline text-ink font-bold text-[15px] h-11 px-2 rounded-[12px] hover:bg-ground"
      >
        <Gem size={19} className="text-violet" aria-hidden />
        {data.gems.toLocaleString("vi-VN")}
      </Link>
    </>
  );
}

/** Khung trang người học: menu trái trên máy tính, thanh dưới trên điện thoại. */
export function AppShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const pathname = usePathname();
  const act = activeNav(pathname);
  const mounted = useMounted();
  const { user, isAuthenticated } = useAuthStore();
  const authed = mounted && isAuthenticated;
  const { data: home } = useHome();
  const { data: config } = useAppConfig();
  const translate = useTranslateDialog((s) => s.show);
  const setSearch = useSearchDialog((s) => s.setOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearch]);

  return (
    <div className="flex min-h-dvh bg-ground text-ink">
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-surface focus:p-3"
      >
        Bỏ qua menu
      </a>
      <nav
        aria-label="Menu chính"
        className="hidden lg:flex flex-col gap-1.5 w-58 flex-none sticky top-0 h-dvh overflow-y-auto bg-surface border-r border-line-2 p-5"
      >
        <Link href={authed ? "/learn" : "/"} className="no-underline pb-5 px-2 pt-1">
          <Logo size={30} />
        </Link>
        {NAV.map(({ key, label, href, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            aria-current={key === act ? "page" : undefined}
            className={cn(
              "flex items-center gap-3.5 h-12 px-3.5 rounded-[12px] no-underline text-base flex-none",
              key === act ? "bg-brand text-on-brand font-semibold" : "text-ink-2 font-medium hover:bg-ground",
            )}
          >
            <Icon size={21} aria-hidden />
            {label}
          </Link>
        ))}
        <div className="min-w-0 flex-1 min-h-6" />
        {(!home || home.plan === "FREE") && (
          <Link href="/plans" className="flex flex-col gap-1 p-4 rounded-[16px] bg-gold-soft text-gold-deep no-underline flex-none">
            <span className="text-[15px] font-bold">LingoArena Plus</span>
            <span className="text-[13px] leading-[1.5]">Hỏi AI thoải mái, 4 đề thi thử mỗi tháng.</span>
          </Link>
        )}
      </nav>

      <div className="flex flex-col min-w-0 flex-1">
        {config?.banner?.enabled && config.banner.text && (
          <div className="px-4 py-2.5 text-center text-sm font-semibold bg-gold-soft text-gold-deep">
            {config.banner.href ? <a href={config.banner.href}>{config.banner.text}</a> : config.banner.text}
          </div>
        )}
        <header className="sticky top-0 z-30 flex items-center gap-1 sm:gap-2 px-3 sm:px-6 lg:px-8 h-15 lg:h-18 bg-surface border-b border-line-2">
          {authed ? (
            <CourseSwitch />
          ) : (
            <Link href="/" className="no-underline lg:hidden">
              <Logo size={28} />
            </Link>
          )}
          <div className="min-w-0 flex-1" />
          {authed && <Stats />}
          <IconBtn icon={Search} label="Tìm kiếm" onClick={() => setSearch(true)} className="hidden sm:inline-flex" />
          <IconBtn icon={Languages} label="Dịch nhanh" onClick={() => translate()} className="hidden md:inline-flex" />
          {authed && <Bell />}
          {authed ? (
            <Link href="/profile" aria-label="Hồ sơ" className="no-underline hidden sm:block rounded-full">
              <Av name={user?.displayName || user?.name} src={user?.avatarUrl} size={40} tone="violet" />
            </Link>
          ) : (
            mounted && (
              <>
                <Btn kind="txt" size={44} href="/login">
                  Đăng nhập
                </Btn>
                <Btn size={44} href="/start/language" className="hidden sm:inline-flex">
                  Học miễn phí
                </Btn>
              </>
            )
          )}
        </header>
        <main
          id="noi-dung"
          className={cn("flex flex-col gap-5 lg:gap-6 px-4 py-5 sm:p-6 lg:p-8 pb-40 lg:pb-26 w-full mx-auto", wide ? "max-w-[1400px]" : "max-w-[1180px]")}
        >
          {children}
        </main>
      </div>

      <nav
        aria-label="Menu chính"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 flex items-center bg-surface border-t border-line-2 px-1 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        {NAV.map(({ key, label, href, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            aria-current={key === act ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 min-w-0 flex-1 py-1.5 rounded-[12px] no-underline text-xs font-semibold", key === act ? "text-brand" : "text-ink-3")}
          >
            <Icon size={23} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <SearchDialog />
      <TranslateDialog />
      <AssistantWidget />
      <Background />
      {pathname === "/learn" && <InstallInvite />}
    </div>
  );
}
