"use client";

import { Btn, IconBtn, Logo, useMounted } from "@/components/kit";
import { Link, usePathname } from "@/i18n/routing";
import { OPERATOR_NAME, SUPPORT_EMAIL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ThemeButton } from "./ThemeButton";

const LINKS = [
  { label: "Khóa học", href: "/courses" },
  { label: "Luyện thi", href: "/luyen-thi" },
  { label: "Bảng giá", href: "/pricing" },
  { label: "Giới thiệu", href: "/about" },
];

const FOOT: [string, [string, string][]][] = [
  [
    "Học",
    [
      ["Tiếng Anh", "/start/language?khoa=en"],
      ["Tiếng Trung", "/start/language?khoa=zh"],
      ["Từ vựng", "/tu-vung"],
      ["Ngữ pháp", "/ngu-phap"],
      ["Khóa học video", "/courses"],
      ["Bảng giá", "/pricing"],
    ],
  ],
  [
    "Luyện thi",
    [
      ["TOEIC", "/luyen-thi/toeic"],
      ["IELTS", "/luyen-thi/ielts"],
      ["VSTEP", "/luyen-thi/vstep"],
      ["Aptis", "/luyen-thi/aptis"],
      ["HSK", "/luyen-thi/hsk"],
    ],
  ],
  [
    "LingoArena",
    [
      ["Giới thiệu", "/about"],
      ["Điều khoản dịch vụ", "/terms"],
      ["Quyền riêng tư", "/privacy"],
      ["Quy chế hoạt động", "/operating"],
      ["Nguồn dữ liệu", "/sources"],
    ],
  ],
];

/** Khung trang công khai: đầu trang, nội dung, chân trang. */
export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const mounted = useMounted();
  const authed = useAuthStore((s) => s.isAuthenticated) && mounted;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="sticky top-0 z-30 bg-surface border-b border-line-2">
        <div className="flex items-center gap-2 px-4 sm:px-10 h-17 lg:h-19">
          <Link href="/" className="no-underline" aria-label="LingoArena, trang chủ">
            <Logo size={32} />
          </Link>
          <nav aria-label="Trang" className="hidden lg:flex gap-1 ml-6">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={cn("flex items-center h-11 px-3 no-underline text-[15px]", pathname === l.href ? "text-brand font-semibold" : "text-ink-2 font-medium hover:text-ink")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="min-w-0 flex-1" />
          <span className="hidden sm:block">
            <ThemeButton />
          </span>
          {authed ? (
            <Btn size={44} href="/learn">
              Vào học
            </Btn>
          ) : (
            <>
              <Btn kind="txt" size={44} href="/login" className="hidden sm:inline-flex">
                Đăng nhập
              </Btn>
              <Btn size={44} href="/start/language">
                Học miễn phí
              </Btn>
            </>
          )}
          <IconBtn
            icon={menu ? X : Menu}
            label={menu ? "Đóng menu" : "Mở menu"}
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
            className="lg:hidden"
          />
        </div>
        {menu && (
          <nav aria-label="Trang" className="lg:hidden flex flex-col px-4 pb-4 border-t border-line-2">
            {[...LINKS, ...(authed ? [] : [{ label: "Đăng nhập", href: "/login" }])].map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMenu(false)} className="flex items-center h-12 no-underline text-ink text-base font-medium">
                {l.label}
              </Link>
            ))}
            <div className="flex items-center justify-between h-12 text-base font-medium sm:hidden">
              Nền sáng, nền tối
              <ThemeButton />
            </div>
          </nav>
        )}
      </header>
      <main className="flex flex-col min-w-0 flex-1">{children}</main>
      <footer className="bg-night text-on-night px-5 sm:px-10 pt-12 pb-7 flex flex-col gap-8">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-8 max-w-300 w-full mx-auto">
          <div className="flex flex-col gap-3.5">
            <Logo size={30} className="text-on-night" />
            <p className="text-sm leading-[1.65] text-night-2">
              Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, bằng tiếng Việt, đến khi thi được.
            </p>
          </div>
          {FOOT.map(([title, links]) => (
            <div key={title} className="flex flex-col gap-1">
              <span className="text-sm font-semibold pb-2">{title}</span>
              {links.map(([label, href]) => (
                <Link key={href} href={href} className="flex items-center h-9 text-sm no-underline text-night-2 hover:text-on-night">
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <p className="text-[13px] leading-[1.6] text-night-2 max-w-300 w-full mx-auto">
          Đơn vị vận hành: {OPERATOR_NAME}. Hỗ trợ: {SUPPORT_EMAIL}. LingoArena không liên kết với các đơn vị tổ chức kỳ
          thi TOEIC, IELTS, VSTEP, Aptis, HSK.
        </p>
      </footer>
    </div>
  );
}
