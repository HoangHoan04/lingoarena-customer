"use client";

import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Bell, CreditCard, LifeBuoy, LockKeyhole, Shield, SlidersHorizontal, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export type SettingsKey = "info" | "learning" | "notifications" | "privacy" | "security" | "subscription" | "support";
const ITEMS: [SettingsKey, string, string, LucideIcon][] = [
  ["info", "Thông tin", "/profile?tab=info", UserRound],
  ["learning", "Cài đặt học", "/profile?tab=learning", SlidersHorizontal],
  ["notifications", "Thông báo", "/notifications?tab=preferences", Bell],
  ["privacy", "Quyền riêng tư", "/profile?tab=privacy", Shield],
  ["security", "Bảo mật", "/profile?tab=security", LockKeyhole],
  ["subscription", "Gói đăng ký", "/profile?tab=subscription", CreditCard],
  ["support", "Trợ giúp", "/support", LifeBuoy],
];

/** Khung trang cài đặt: menu bên trái trên máy tính, dải ngang trên điện thoại. */
export function SettingsFrame({ at, title, desc, back = "/profile", children }: { at: SettingsKey; title: string; desc?: ReactNode; back?: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && nav.current) nav.current.scrollLeft = el.offsetLeft - 60;
  }, [at]);
  return (
    <>
      <PageHead back={back} title={title} desc={desc} />
      <div className="grid gap-5 lg:gap-6 items-start lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav ref={nav} aria-label="Cài đặt" className="relative flex items-center gap-1 p-2 rounded-[20px] bg-surface border border-line-2 min-w-0 overflow-x-auto no-scrollbar lg:flex-col lg:items-stretch lg:p-2.5">
          {ITEMS.map(([k, label, href, Icon]) => (
            <Link
              key={k}
              href={href}
              aria-current={k === at ? "page" : undefined}
              className={cn("flex items-center gap-3 h-12 px-3.5 rounded-[12px] no-underline text-[15px] whitespace-nowrap flex-none", k === at ? "bg-brand-soft text-brand font-bold" : "text-ink-2 font-medium hover:bg-ground")}
            >
              <Icon size={19} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-5 min-w-0">{children}</div>
      </div>
    </>
  );
}
