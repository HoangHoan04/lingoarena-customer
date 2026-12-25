"use client";

import { Btn, H2, Logo, Modal, P } from "@/components/kit";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const DONE = "la-lessons-done";
const ASKED = "la-install-asked";
let deferred: InstallEvent | null = null;
if (typeof window !== "undefined")
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
  });

/** Gọi sau mỗi bài học xong, để biết lúc nào nên mời cài. */
export const countLesson = () => localStorage.setItem(DONE, String(Number(localStorage.getItem(DONE) || 0) + 1));

const installed = () => window.matchMedia("(display-mode: standalone)").matches || !!(navigator as { standalone?: boolean }).standalone;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const STEPS: [string, React.ReactNode][] = [
  [
    "Bấm nút Chia sẻ ở thanh dưới của Safari",
    <path key="a" d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2" />,
  ],
  ["Kéo xuống, chọn Thêm vào MH chính", <path key="b" d="M4 4h16v16H4zM12 8v8M8 12h8" />],
  ["Bấm Thêm, rồi mở LingoArena từ màn hình chính", <path key="c" d="M5 12.5l4.5 4.5L19 7.5" />],
];

/** Mời thêm vào màn hình chính: sau bài học thứ 3, nhiều nhất hai lần, chỉ trên điện thoại. */
export function InstallInvite() {
  const [mode, setMode] = useState<"" | "ask" | "ios">("");
  useEffect(() => {
    const t = setTimeout(() => {
      const asked = Number(localStorage.getItem(ASKED) || 0);
      const done = Number(localStorage.getItem(DONE) || 0);
      if (installed() || asked >= 2 || done < (asked ? 10 : 3) || !window.matchMedia("(max-width: 900px)").matches) return;
      if (isIos()) setMode("ios");
      else if (deferred) setMode("ask");
      else return;
      localStorage.setItem(ASKED, String(asked + 1));
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  const close = () => setMode("");
  return (
    <Modal open={!!mode} onClose={close} title="Thêm LingoArena vào màn hình chính" hideTitle sheet width={460}>
      <div className="flex items-center gap-4 pr-10">
        <span className="flex items-center justify-center size-16 flex-none rounded-[18px] bg-brand-soft flex-none">
          <Logo size={30} text={false} />
        </span>
        <H2>Thêm LingoArena vào màn hình chính</H2>
      </div>
      <P className="text-base">Mở nhanh hơn, có nhắc học và xem được từ đã lưu khi mất mạng.</P>
      {mode === "ios" ? (
        <ol className="flex flex-col gap-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex items-center gap-3.5 text-base leading-[1.5]">
              <span className="flex items-center justify-center size-11 flex-none rounded-[12px] bg-line-2 flex-none">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {d}
                </svg>
              </span>
              <span>
                <b>{i + 1}.</b> {t}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <Btn
          block
          onClick={async () => {
            await deferred?.prompt();
            deferred = null;
            close();
          }}
        >
          Thêm vào màn hình chính
        </Btn>
      )}
      <Btn block kind="txt" onClick={close}>
        {mode === "ios" ? "Đã hiểu" : "Để sau"}
      </Btn>
    </Modal>
  );
}
