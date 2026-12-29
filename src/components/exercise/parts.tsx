"use client";

import { Buddy } from "@/components/cast/Buddy";
import { CastCtx } from "@/components/cast/host";
import { Av, Btn, Hanzi, type Tone } from "@/components/kit";
import { hasHan, type CourseTone } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { Answer, Exercise, ExerciseOf, ExOption, ExText, ExType, GradeResult, Settings } from "@/types/v2";
import type { Verdict } from "@/lib/exercise/grade";
import { Mic, Snail, Square, Volume2 } from "lucide-react";
import { DynamicIcon, iconNames, type IconName } from "lucide-react/dynamic";
import { Fragment, useContext, useEffect, useState, type ReactNode } from "react";

export type ExCtx = {
  tone: CourseTone;
  settings: Settings;
  /** Phiên học, thiếu khi làm bài xếp lớp */
  sessionId?: string;
  onHint?: () => void;
  grade?: (body: { text?: string; audioBase64?: string; mimeType?: string; transcript?: string }) => Promise<GradeResult>;
};

export type ViewProps<K extends ExType> = {
  ex: ExerciseOf<K>;
  answer: Answer | null;
  setAnswer: (a: Answer | null) => void;
  /** Kết thúc câu ngay, không cần bấm Kiểm tra */
  finish: (a: Answer, v?: Verdict) => void;
  locked: boolean;
  verdict?: Verdict | null;
  ctx: ExCtx;
};

export const SOFT = { brand: "bg-brand-soft", plum: "bg-plum-soft" } as const;
export const BD = { brand: "border-2 border-brand", plum: "border-2 border-plum" } as const;
export const BG = { brand: "bg-brand", plum: "bg-plum" } as const;
export const TX = { brand: "text-brand", plum: "text-plum" } as const;

/** Từ lần gặp thứ hai trở đi thì ẩn pinyin nếu người học chọn "Từ mới". */
export const pinyinOf = (ctx: ExCtx, reading?: string, isNew = true) =>
  ctx.settings.learning.pinyinMode === "OFF" || (ctx.settings.learning.pinyinMode === "NEW_ONLY" && !isNew)
    ? undefined
    : reading;

export function say(t: Pick<ExText, "text" | "ttsText" | "audioUrl"> & { lang?: ExText["lang"] }, rate = 1, onEnd?: () => void) {
  const text = t.ttsText || t.text;
  speak(text, t.lang ?? (hasHan(text) ? "zh-Hans" : "en"), { url: t.audioUrl, rate, onEnd });
}

export function SpeakBtn({ tone, size = 76, onPlay, label = "Nghe lại" }: { tone: CourseTone; size?: number; onPlay: () => void; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-replay
      onClick={onPlay}
      style={{ width: size, height: size }}
      className={cn("flex items-center justify-center rounded-full text-on-brand flex-none transition active:scale-95", BG[tone])}
    >
      <Volume2 size={Math.round(size * 0.42)} aria-hidden />
    </button>
  );
}

export function SlowBtn({ onPlay }: { onPlay: () => void }) {
  return (
    <button type="button" onClick={onPlay} className="flex items-center gap-2 h-11 px-3.5 rounded-[12px] text-sm font-semibold bg-surface border border-line text-ink hover:bg-ground">
      <Snail size={18} aria-hidden />
      Nghe chậm
    </button>
  );
}

/** Tự phát khi mở câu nếu cài đặt cho phép. */
export function useAutoPlay(ctx: ExCtx, id: string, play: () => void, force = false) {
  useEffect(() => {
    if (!force && !ctx.settings.learning.autoPlayAudio) return;
    const t = setTimeout(play, 250);
    return () => clearTimeout(t);
    // Chỉ phát một lần cho mỗi câu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}

type Mark = "ok" | "bad" | null;
export const markOf = (key: string, correctKey: string | undefined, chosen: string | undefined, locked: boolean): Mark =>
  !locked || !correctKey ? null : key === correctKey ? "ok" : key === chosen ? "bad" : null;

export const choiceCls = (on: boolean, tone: CourseTone, mark: Mark) =>
  mark === "ok"
    ? cn("bg-ok-soft border-2 border-ok", on && "animate-hop")
    : mark === "bad"
      ? "bg-bad-soft border-2 border-bad animate-shake"
      : on
        ? `${SOFT[tone]} ${BD[tone]}`
        : "bg-surface border border-line enabled:hover:bg-ground";

/** Ô trả lời tự ghép hoặc tự gõ: nảy khi đúng, rung nhẹ khi sai. */
export const reactCls = (v?: Verdict | null) => (!v || v.unavailable || v.skipped ? "" : v.correct ? "animate-hop" : "animate-shake");

/** Người dẫn câu hỏi, đứng cạnh nút nghe và nhép miệng theo giọng đọc. */
export function Host({ size = 104, partner }: { size?: number; /** Người kể chuyện, ở lại khi câu đã chấm. */ partner?: boolean }) {
  const cast = useContext(CastCtx);
  return cast && <Buddy who={partner ? cast.partner : cast.host} bust talk size={size} className={cn("transition duration-200", cast.away && !partner && "opacity-0 translate-y-3")} />;
}

export function Choices({
  options,
  value,
  onPick,
  tone,
  correctKey,
  locked,
  ctx,
}: {
  options: ExOption[];
  value?: string;
  onPick: (key: string) => void;
  tone: CourseTone;
  correctKey?: string;
  locked: boolean;
  ctx?: ExCtx;
}) {
  return (
    <div role="group" aria-label="Các lựa chọn" className="flex flex-col gap-2.5">
      {options.map((o, i) => (
        <button
          key={o.key}
          type="button"
          data-choice={i + 1}
          aria-pressed={o.key === value}
          disabled={locked}
          onClick={() => {
            onPick(o.key);
            if (o.audioUrl || o.ttsText) say({ text: o.text ?? "", ttsText: o.ttsText, audioUrl: o.audioUrl });
          }}
          className={cn("flex items-center gap-3.5 min-h-14.5 px-4 py-2.5 rounded-[16px] text-[17px] font-medium text-left text-ink", choiceCls(o.key === value, tone, markOf(o.key, correctKey, value, locked)))}
        >
          <span className="flex items-center justify-center size-7 flex-none rounded-[8px] text-[13px] font-bold border border-line bg-surface flex-none">{i + 1}</span>
          {hasHan(o.text) ? (
            <Hanzi text={o.text!} pinyin={ctx ? pinyinOf(ctx, o.reading) : o.reading} size={22} />
          ) : (
            <span>
              {o.text ?? o.reading}
              {o.text && o.reading && <span className="text-ink-3 text-[15px]"> {o.reading}</span>}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Câu trong bong bóng. Bấm vào từng từ để xem nghĩa, tính là dùng gợi ý. */
export function Glossed({ text, glosses, onHint, className }: { text: string; glosses?: Record<string, string>; onHint?: () => void; className?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!glosses || !Object.keys(glosses).length) return <span className={className}>{text}</span>;
  const map = new Map(Object.entries(glosses).map(([k, v]) => [k.toLowerCase(), v]));
  const parts = hasHan(text)
    ? splitHan(text, Object.keys(glosses))
    : text.split(/([^\p{L}\p{M}'’-]+)/u).filter((x) => x !== "");
  return (
    <span className={className} lang={hasHan(text) ? "zh-Hans" : "en"}>
      {parts.map((w, i) => {
        const g = map.get(w.toLowerCase());
        if (!g) return <Fragment key={i}>{w}</Fragment>;
        return (
          <span key={i} className="relative">
            <button
              type="button"
              aria-label={`${w}: xem nghĩa`}
              aria-expanded={open === i}
              onClick={() => {
                setOpen(open === i ? null : i);
                onHint?.();
              }}
              className="p-0 bg-transparent text-ink underline decoration-dotted decoration-[var(--mute)] underline-offset-[6px]"
            >
              {w}
            </button>
            {open === i && (
              <span role="status" className="absolute z-20 left-0 top-full mt-2 px-3 py-2 rounded-[10px] bg-ink text-surface text-sm font-medium leading-[1.4] whitespace-nowrap shadow-card">
                {g}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function splitHan(text: string, keys: string[]) {
  const ks = [...keys].sort((a, b) => b.length - a.length);
  const out: string[] = [];
  let i = 0;
  while (i < text.length) {
    const k = ks.find((x) => x && text.startsWith(x, i));
    out.push(k ?? text[i]);
    i += k?.length ?? 1;
  }
  return out;
}

export function Bubble({
  children,
  who = "L",
  tone = "violet",
  right,
  partner,
  quiet,
}: {
  children: ReactNode;
  who?: string;
  tone?: Tone;
  right?: boolean;
  /** Lời của người đối thoại, không phải người dẫn bài. */
  partner?: boolean;
  /** Không nhép miệng, vì đang đọc câu khác. */
  quiet?: boolean;
}) {
  const cast = useContext(CastCtx);
  return (
    <div className={cn("flex items-center items-start gap-2.5", right && "justify-end")}>
      {!right &&
        (cast ? (
          <Buddy who={partner ? cast.partner : cast.host} bust talk={!quiet} size={partner ? 68 : 76} className={cn("transition duration-200", cast.away && !partner && "opacity-0 translate-y-3")} />
        ) : (
          <Av name={who} tone={tone} size={40} />
        ))}
      <div className={cn("p-4 rounded-[18px] text-[17px] leading-[1.55] max-w-[min(420px,82%)]", right ? "bg-brand-soft" : "bg-ground")}>{children}</div>
    </div>
  );
}

export function MicBtn({ tone, on, busy, onClick }: { tone: CourseTone; on: boolean; busy?: boolean; onClick: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3.5">
      <button
        type="button"
        aria-label={on ? "Dừng ghi âm" : "Bấm để nói"}
        disabled={busy}
        onClick={onClick}
        className={cn("flex items-center justify-center size-24 flex-none rounded-full text-on-brand transition disabled:opacity-50", BG[tone])}
        style={on ? { boxShadow: `0 0 0 12px var(--${tone}-soft)` } : undefined}
      >
        {on ? <Square size={36} aria-hidden /> : <Mic size={38} aria-hidden />}
      </button>
      <span role="status" className="text-[15px] font-semibold text-ink-2">
        {busy ? "Đang chấm" : on ? "Đang nghe, bấm để dừng" : "Bấm để nói"}
      </span>
    </div>
  );
}

const ICONS = new Set<string>(iconNames);
export function Picture({ option, size = 64 }: { option: ExOption; size?: number }) {
  if (option.imageUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={option.imageUrl} alt="" className="max-h-full max-w-full object-contain" style={{ height: size * 1.4 }} />;
  const name = option.icon && ICONS.has(option.icon) ? (option.icon as IconName) : null;
  return name ? <DynamicIcon name={name} size={size} strokeWidth={1.5} aria-hidden /> : null;
}

export const Instruction = ({ children }: { children: ReactNode }) => (
  <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl lg:text-[32px] font-bold lg:font-extrabold leading-[1.25]">{children}</h1>
);

export type { Exercise };
export { Btn };
