"use client";

import { Btn } from "@/components/kit/button";
import { useToastStore } from "@/stores/useToastStore";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { Buddy } from "./Buddy";
import { CountUp } from "./CountUp";
import type { Milestone } from "./milestones";
import { sceneAt } from "./scenes";

const SPARKS = [[46, 34, "#FFB71B"], [326, 88, "#F39AA8"], [346, 36, "#8FD6C8"]] as const;

/** Phần hình và chữ của một mốc chuỗi ngày, dùng ở màn sau bài và trang chuỗi ngày. */
export function MilestoneArt({ m }: { m: Milestone }) {
  const s = sceneAt(m.scene);
  const many = m.cast.length > 3;
  return (
    <div className="flex flex-col items-center text-center overflow-hidden rounded-[28px]" style={{ background: `linear-gradient(${m.sky[0]}, ${m.sky[1]})`, color: m.ink }}>
      <div className="relative flex flex-col items-center gap-3 w-full px-5 pt-7">
        {m.days === 100 && (
          <svg aria-hidden viewBox="0 0 390 110" className="absolute inset-x-0 top-3 w-full">
            {SPARKS.map(([x, y, f], i) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <g className="animate-pop" style={{ animationDelay: `${i * 0.18}s`, transformBox: "fill-box", transformOrigin: "center" }}>
                  {Array.from({ length: 10 }, (_, k) => (
                    <path key={k} d="M0 -8V-20" stroke={f} strokeWidth="3" strokeLinecap="round" transform={`rotate(${k * 36})`} />
                  ))}
                </g>
              </g>
            ))}
          </svg>
        )}
        <span className="font-heading text-[104px] sm:text-[120px] font-extrabold leading-[0.9] tracking-[-0.03em]">
          <CountUp to={m.days} />
        </span>
        <span className="font-heading text-[26px] font-extrabold leading-none">ngày học liên tục</span>
        <span aria-hidden className="flex flex-wrap justify-center pt-1" style={{ gap: m.beads.gap, width: m.beads.cols * (m.beads.size + m.beads.gap) }}>
          {Array.from({ length: m.days }, (_, i) => (
            <span key={i} className="block rounded-full bg-[#FFB71B] animate-pop" style={{ width: m.beads.size, height: m.beads.size, animationDelay: `${(i / m.days) * 0.7}s` }} />
          ))}
        </span>
      </div>
      <div className="relative w-full h-52 mt-1 overflow-hidden">
        <svg aria-hidden viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 w-full h-40" dangerouslySetInnerHTML={{ __html: `${s.art}<rect y="110" width="600" height="20" fill="${s.ground}"/>` }} />
        <span className="absolute inset-x-0 bottom-2 h-1.5 bg-ink-fixed" />
        <div className="absolute inset-x-2 bottom-3 flex items-end justify-center">
          {m.cast.map((c, i) => (
            <span key={c.who} className="flex justify-center min-w-0" style={{ flex: many ? "1 1 0" : undefined, zIndex: c.who === "nghe" ? 1 : 0 }}>
              <Buddy who={c.who} mood={c.mood} size={many ? (i === 2 ? 84 : 74) : m.cast.length > 1 ? 108 : 148} className={many ? "-mx-3" : undefined} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ShareCardBtn({ m, kind = "sec" }: { m: Milestone; kind?: "sec" | "gold" }) {
  const toast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState(false);
  const share = async () => {
    setBusy(true);
    try {
      const { milestoneCard } = await import("./share");
      const file = new File([await milestoneCard(m)], `lingoarena-${m.days}-ngay.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `Tôi đã học ${m.days} ngày liên tục trên LingoArena.` });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        toast("Đã tải thẻ về máy, bạn đăng lên đâu cũng được.", "success");
      }
    } catch (e) {
      if ((e as { name?: string })?.name !== "AbortError") toast("Chưa tạo được thẻ, bạn thử lại nhé.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Btn block kind={kind} icon={Share2} loading={busy} onClick={() => void share()}>
      Chia sẻ thẻ {m.days} ngày
    </Btn>
  );
}
