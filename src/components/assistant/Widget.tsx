"use client";

import { IconBtn } from "@/components/kit";
import { usePathname } from "@/i18n/routing";
import { useAuthStore } from "@/stores/useAuthStore";
import { Maximize2, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChatPane } from "./Chat";
import { useAssistant } from "./store";

/** Nút tròn góc dưới phải và cửa sổ trợ lý. Chỉ gắn ở khung trang thường, không có trong phòng học và phòng thi. */
export function AssistantWidget() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const { open, setOpen, chatId, setChat, draft } = useAssistant();
  const path = usePathname();
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector("textarea")?.focus();
    const key = (e: KeyboardEvent) => {
      // Hộp thoại mở bên trên tự xử lý phím Esc của nó
      if (e.key !== "Escape" || document.querySelector('[role="dialog"][data-open]')) return;
      setOpen(false);
      btn.current?.focus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, setOpen]);
  if (!authed) return null;
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label="Mở trợ lý LingoBot"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="fixed z-30 right-4 bottom-23 lg:right-7 lg:bottom-7 flex items-center justify-center size-14 rounded-full bg-brand text-on-brand shadow-pop hover:bg-brand-hover"
      >
        <Sparkles size={24} aria-hidden />
      </button>
      {open && (
        <section
          ref={box}
          role="complementary"
          aria-label="Trợ lý LingoBot"
          className="fixed z-40 inset-0 sm:inset-auto sm:right-7 sm:bottom-7 sm:w-105 sm:h-[min(640px,calc(100dvh-56px))] flex flex-col sm:rounded-[24px] bg-surface text-ink shadow-pop overflow-hidden sm:border border-line animate-rise"
        >
          <header className="flex items-center gap-1.5 py-3 pl-4 pr-2 border-b border-line-2">
            <span className="flex items-center justify-center size-10 flex-none rounded-[12px] bg-brand text-on-brand flex-none mr-1">
              <Sparkles size={20} aria-hidden />
            </span>
            <b className="min-w-0 flex-1 text-base">LingoBot</b>
            {chatId && <IconBtn icon={Plus} label="Đoạn chat mới" onClick={() => setChat(null)} />}
            <IconBtn icon={Maximize2} label="Mở rộng" href="/assistant" onClick={() => setOpen(false)} />
            <IconBtn icon={X} label="Đóng" onClick={() => setOpen(false)} />
          </header>
          <ChatPane key={draft} context={{ path, title: document.title.replace(/ \| LingoArena$/, "") }} />
        </section>
      )}
    </>
  );
}
