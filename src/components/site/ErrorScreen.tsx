import { Logo } from "@/components/kit";
import type { ReactNode } from "react";

/** Khung trang lỗi: hình đoạn tuyến bị ngắt, tiêu đề, giải thích, nút. */
export function ErrorScreen({
  code,
  title,
  desc,
  actions,
  art,
}: {
  code: string;
  title: string;
  desc: string;
  actions: ReactNode;
  art: "missing" | "paused";
}) {
  return (
    <div className="flex flex-col min-h-dvh bg-ground text-ink">
      <header className="px-5 sm:px-10 h-19 flex items-center">
        <a href="/" className="no-underline" aria-label="LingoArena, trang chủ">
          <Logo size={32} />
        </a>
      </header>
      <main className="min-w-0 flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="flex flex-col items-center text-center gap-6 max-w-155">
          <div className="flex items-center w-full max-w-105" aria-hidden>
            <span className="block h-1.75 min-w-0 flex-1 bg-brand" />
            <span className="block size-6 flex-none rounded-full bg-brand" />
            <span className="block h-1.75 min-w-0 flex-1 bg-brand" />
            {art === "missing" ? (
              <>
                <span className="block size-8.5 flex-none rounded-full border-6 border-bad" />
                <span className="block min-w-0 flex-1 border-t-7 border-dotted border-mute" />
              </>
            ) : (
              <>
                <span className="flex items-center justify-center gap-1 size-11 flex-none rounded-full bg-gold">
                  <span className="block w-1 h-4 rounded-[4px] bg-ink-fixed" />
                  <span className="block w-1 h-4 rounded-[4px] bg-ink-fixed" />
                </span>
                <span className="block h-1.75 min-w-0 flex-1 bg-mute" />
              </>
            )}
          </div>
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[32px] sm:text-[44px] font-extrabold leading-[1.1]">{title}</h1>
          <p className="text-[17px] leading-[1.6] text-ink-2 text-pretty">{desc}</p>
          <div className="flex items-center flex-wrap justify-center gap-3">{actions}</div>
          <span className="text-sm text-ink-3">{code}</span>
        </div>
      </main>
    </div>
  );
}
