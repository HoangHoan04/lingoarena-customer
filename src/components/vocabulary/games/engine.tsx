"use client";

import { Btn, IconBtn, Mixed } from "@/components/kit";
import { useSettings } from "@/hooks/useLearn";
import { hasHan } from "@/lib/lang";
import { playErrorSound, playSuccessSound } from "@/lib/sound";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { Check, CircleCheck, CircleX, Delete, Volume2 } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type Level = "easy" | "normal" | "hard";

export type GameCtx = {
  level: Level;
  /** Các từ của ván này, đã xáo. */
  words: VocabWord[];
  /** Mọi từ hợp với trò, dùng làm đáp án nhiễu. */
  pool: VocabWord[];
  paused: boolean;
  streak: number;
  score: number;
  /** Báo kết quả một từ, trả về số điểm được cộng. Mỗi từ chỉ tính lần đầu. */
  answer: (word: VocabWord, ok: boolean, points?: number) => number;
  add: (points: number) => void;
  finish: () => void;
  /** Thay đồng hồ đếm lên bằng số giây còn lại. */
  setClock: (sec: number | null) => void;
  /** Dòng nhỏ dưới tên trò, ví dụ "Từ 3 trên 10". */
  setNote: (s: string) => void;
};
const Ctx = createContext<GameCtx | null>(null);
export const GameProvider = Ctx.Provider;
export const useGame = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useGame cần nằm trong GameProvider");
  return c;
};

export const POINTS = 40;
export const HINT = 20;
/** Đúng liên tiếp thì điểm nhân lên. */
export const multiplier = (streak: number) => (streak >= 6 ? 1.5 : streak >= 3 ? 1.25 : 1);

export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const lettersOf = (w: VocabWord) => w.headword.trim().toUpperCase();
export const exampleOf = (w: VocabWord) => {
  const x = w.examples?.[0];
  return { text: (w.exampleEn || x?.sentence || "").trim(), vi: (w.exampleVi || x?.translation || "").trim() };
};
export const readingOf = (w: VocabWord) => (hasHan(w.headword) ? (w.ipaUs ?? "").replace(/^\/|\/$/g, "") : formatIpa(w));
export const sayWord = (w: VocabWord, rate = 1) =>
  speak(w.headword, hasHan(w.headword) ? "zh-Hans" : "en", { url: w.audioUsUrl || w.audioUkUrl || undefined, rate });
export const same = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

export function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(row[j] + 1, cur[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = cur;
  }
  return row[b.length];
}

export function useSounds() {
  const { settings } = useSettings();
  const on = settings.learning.soundEffects;
  return useCallback((ok: boolean) => void (on && (ok ? playSuccessSound() : playErrorSound())), [on]);
}

/** Gọi `fn` sau `ms`, tự hủy khi rời trò. */
export function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => {
    const list = ids.current;
    return () => list.forEach(clearTimeout);
  }, []);
  return useCallback((fn: () => void, ms: number) => void ids.current.push(window.setTimeout(fn, ms)), []);
}

/** Đi lần lượt qua các từ của ván: chấm, hiện đáp án, rồi sang từ sau. */
export function useTurns(words: VocabWord[], noun = "Từ") {
  const g = useGame();
  const ding = useSounds();
  const [i, setI] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; got: number } | null>(null);
  const { setNote } = g;
  const total = words.length;
  useEffect(() => setNote(`${noun} ${i + 1} trên ${total}`), [setNote, noun, i, total]);
  const grade = (ok: boolean, points = POINTS) => {
    if (result) return;
    ding(ok);
    setResult({ ok, got: g.answer(words[i], ok, points) });
  };
  const next = () => {
    stopSpeaking();
    if (i + 1 >= total) return g.finish();
    setI(i + 1);
    setResult(null);
  };
  return { i, word: words[i], result, grade, next };
}

/** Đếm lùi, dừng khi hết hoặc khi đang mở hộp thoát. */
export function useCountdown(seconds: number, active: boolean, key: unknown, onZero: () => void) {
  const { paused } = useGame();
  const [left, setLeft] = useState(seconds);
  const [was, setWas] = useState(key);
  if (was !== key) {
    setWas(key);
    setLeft(seconds);
  }
  const zero = useRef(onZero);
  useEffect(() => {
    zero.current = onZero;
  });
  const run = active && !paused && seconds > 0;
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setLeft((x) => Math.max(0, +(x - 0.1).toFixed(1))), 100);
    return () => clearInterval(t);
  }, [run, key]);
  const out = run && left <= 0;
  useEffect(() => {
    if (out) zero.current();
  }, [out]);
  return [left, setLeft] as const;
}

/** Bàn phím thật: chữ cái, xóa, Enter. Bỏ qua khi đang gõ trong ô nhập hoặc đứng trên nút. */
export function useTyping(on: { letter: (c: string) => void; back?: () => void; enter?: () => void }, active = true) {
  const { paused } = useGame();
  const ref = useRef(on);
  useEffect(() => {
    ref.current = on;
  });
  useEffect(() => {
    if (!active || paused) return;
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
      if (/^[a-z]$/i.test(e.key)) ref.current.letter(e.key.toUpperCase());
      else if (e.key === "Backspace") ref.current.back?.();
      else if (e.key === "Enter" && el.tagName !== "BUTTON") ref.current.enter?.();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [active, paused]);
}

/** Khung một lượt chơi: phần chơi ở giữa, nút ở chân. */
export function Stage({ children, footer, top, wide }: { children: ReactNode; footer?: ReactNode; top?: ReactNode; wide?: boolean }) {
  const w = wide ? "max-w-[640px]" : "max-w-[520px]";
  return (
    <>
      <main className={cn("flex flex-col gap-5 min-w-0 flex-1 p-5 w-full mx-auto", w)}>
        {top}
        {children}
      </main>
      {footer && <footer className={cn("flex flex-col gap-2.5 p-5 pt-0 pb-7 w-full mx-auto", w)}>{footer}</footer>}
    </>
  );
}

export const Middle = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("flex flex-col items-center justify-center min-w-0 flex-1 gap-7 w-full", className)}>{children}</div>
);
export const Clue = ({ children }: { children: ReactNode }) => <p className="text-[18px] leading-[1.5] text-ink-2 text-center text-balance">{children}</p>;
export const Big = ({ children, className }: { children: string; className?: string }) => (
  <h2 className={cn("font-heading tracking-[-0.01em] text-balance text-center font-extrabold leading-[1.15] break-words max-w-full", children.length > 18 ? "text-[28px]" : "text-[36px]", className)}>
    <Mixed>{children}</Mixed>
  </h2>
);

/** Kết quả của lượt vừa rồi, kèm từ, cách đọc và câu ví dụ để nhớ lâu hơn. */
export function Verdict({ ok, got, word, title, children, onNext, nextLabel = "Tiếp tục", mute }: { ok: boolean; got?: number; word?: VocabWord; title?: string; children?: ReactNode; onNext: () => void; nextLabel?: string; mute?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { settings } = useSettings();
  const auto = settings.learning.autoPlayAudio && !mute;
  const said = useRef(false);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("[data-next]")?.focus({ preventScroll: true });
    if (!auto || !word || said.current) return;
    const t = setTimeout(() => {
      said.current = true;
      sayWord(word);
    }, 450);
    return () => clearTimeout(t);
  }, [auto, word]);
  const ex = word ? exampleOf(word) : null;
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <div ref={ref} role="status" className={cn("flex flex-col gap-3.5 p-4.5 rounded-[20px] animate-rise", ok ? "bg-ok-soft" : "bg-bad-soft")}>
      <div className={cn("flex items-center gap-2.5 text-[17px] font-bold", ok ? "text-ok" : "text-bad")}>
        <Icon size={22} aria-hidden />
        <span className="flex-1">{title ?? (ok ? "Chính xác" : "Chưa đúng")}</span>
        {!!got && <span className="tabular-nums">+{got}</span>}
      </div>
      {word && (
        <div className="flex items-start gap-3">
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <span className="text-[17px] font-bold leading-[1.4]">
              <Mixed>{word.headword}</Mixed> <span className="font-normal text-[15px] text-ink-2">{readingOf(word)}</span>
            </span>
            {word.meaningVi && <span className="text-[15px] leading-[1.5]">{word.meaningVi}</span>}
            {ex?.text && (
              <span className="text-sm leading-[1.5] text-ink-2 line-clamp-2">
                <Mixed>{ex.text}</Mixed>
              </span>
            )}
          </div>
          <IconBtn icon={Volume2} label={`Nghe ${word.headword}`} onClick={() => sayWord(word)} />
        </div>
      )}
      {children}
      <Btn data-next size={56} block kind={ok ? "ok" : "bad"} onClick={onNext}>
        {nextLabel}
      </Btn>
    </div>
  );
}

export type Mark = "ok" | "bad" | "on" | "dim" | null;
/** Ô đáp án dùng cho các trò chọn. Phím số chọn nhanh. */
export function Answers({ items, cols = 1, marks, disabled, onPick }: { items: string[]; cols?: 1 | 2; marks: (i: number) => Mark; disabled?: boolean; onPick: (i: number) => void }) {
  const { paused } = useGame();
  const ref = useRef(onPick);
  useEffect(() => {
    ref.current = onPick;
  });
  const n = items.length;
  useEffect(() => {
    if (disabled || paused) return;
    const f = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (k >= 1 && k <= n && !/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) ref.current(k - 1);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [disabled, paused, n]);
  return (
    <div className={cn("grid gap-2.5 w-full", cols === 2 && "grid-cols-2")}>
      {items.map((x, i) => {
        const m = marks(i);
        return (
          <button
            key={`${i}-${x}`}
            type="button"
            disabled={disabled}
            aria-pressed={m === "on"}
            onClick={() => onPick(i)}
            className={cn(
              "relative flex items-center justify-center text-center min-h-[58px] px-4 py-3 rounded-[16px] border-2 text-[17px] font-semibold leading-[1.35] break-words min-w-0 transition active:scale-[.985]",
              m === "ok"
                ? "bg-ok-soft border-ok text-ok animate-pop"
                : m === "bad"
                  ? "bg-bad-soft border-bad text-bad animate-shake"
                  : m === "on"
                    ? "bg-brand-soft border-brand text-brand"
                    : "bg-surface border-line text-ink enabled:hover:bg-ground enabled:hover:border-mute",
              m === "dim" && "opacity-50",
            )}
          >
            <Mixed>{x}</Mixed>
            {m === "ok" && <Check size={18} aria-hidden className="absolute right-3.5 hidden sm:block" />}
          </button>
        );
      })}
    </div>
  );
}

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
/** Bàn phím chữ trên màn hình. */
export function Keys({ marks, disabled, onKey, onBack }: { marks?: (k: string) => "ok" | "bad" | null; disabled?: boolean; onKey: (k: string) => void; onBack?: () => void }) {
  return (
    <div className="flex flex-col gap-2 items-center w-full" aria-label="Bàn phím chữ" role="group">
      {ROWS.map((r, y) => (
        <div key={r} className="flex justify-center gap-1 sm:gap-1.5 w-full">
          {[...r].map((k) => {
            const m = marks?.(k);
            return (
              <button
                key={k}
                type="button"
                aria-label={`Chữ ${k}`}
                disabled={disabled || !!m}
                onClick={() => onKey(k)}
                className={cn(
                  "h-11.5 min-w-0 flex-1 max-w-[42px] rounded-[8px] text-base font-semibold transition-colors active:translate-y-px",
                  m === "ok" ? "bg-ok-soft text-ok" : m === "bad" ? "bg-bad-soft text-bad" : "bg-line-2 text-ink enabled:hover:bg-line",
                )}
              >
                {k}
              </button>
            );
          })}
          {y === 2 && onBack && (
            <button type="button" aria-label="Xóa chữ" disabled={disabled} onClick={onBack} className="flex items-center justify-center h-11.5 w-14 flex-none rounded-[8px] bg-line-2 text-ink enabled:hover:bg-line">
              <Delete size={20} aria-hidden />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Các ô gạch chân của một từ. Chữ co lại khi từ dài. */
export function Slots({ cells, onCell, tone }: { cells: { c: string; state?: "ok" | "bad" | "fixed" | "cur"; gap?: boolean }[]; onCell?: (i: number) => void; tone?: "ok" | "bad" | null }) {
  const n = cells.length;
  return (
    <div className={cn("flex justify-center w-full", n > 9 ? "gap-1" : "gap-1.5", tone === "bad" && "animate-shake")}>
      {cells.map((x, i) =>
        x.gap ? (
          <span key={i} className="w-3 flex-none" />
        ) : (
          <button
            key={i}
            type="button"
            tabIndex={onCell && x.c ? 0 : -1}
            aria-label={x.c || "Ô trống"}
            onClick={() => onCell?.(i)}
            className={cn(
              "flex items-center justify-center min-w-0 flex-1 max-w-[46px] h-[54px] border-b-[3px] font-heading font-bold transition-colors",
              n > 11 ? "text-[19px]" : n > 8 ? "text-[23px]" : "text-[28px]",
              tone === "ok" || x.state === "ok" ? "border-ok text-ok" : tone === "bad" || x.state === "bad" ? "border-bad text-bad" : x.state === "cur" ? "border-brand text-brand" : "border-ink-3 text-ink",
              !onCell && "cursor-default",
            )}
          >
            <span key={x.c} className={x.c ? "animate-pop" : undefined}>
              {x.c}
            </span>
          </button>
        ),
      )}
    </div>
  );
}

/** Khối chữ cái bấm được. */
export function Tiles({ items, disabled, onPick }: { items: { c: string; used?: boolean }[]; disabled?: boolean; onPick: (i: number) => void }) {
  return (
    <div className="flex justify-center flex-wrap gap-2.5">
      {items.map((x, i) => (
        <button
          key={i}
          type="button"
          disabled={disabled || x.used}
          onClick={() => onPick(i)}
          aria-hidden={x.used}
          className={cn(
            "size-[54px] rounded-[14px] border-2 font-heading text-2xl font-bold transition active:scale-95",
            x.used ? "bg-line-2 border-line-2 text-transparent" : "bg-surface border-line text-ink enabled:hover:border-brand enabled:hover:text-brand",
          )}
        >
          {x.c}
        </button>
      ))}
    </div>
  );
}

/** Lưới ô chữ co theo bề ngang màn hình. */
export function Grid({ cols, max = 40, children, className }: { cols: number; max?: number; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-1 mx-auto w-full select-none", className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: cols * (max + 4) }}>
      {children}
    </div>
  );
}
