"use client";

import { Bar, Chip, IconBtn, Mixed } from "@/components/kit";
import { cn } from "@/lib/utils";
import { reviewApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { VocabWord } from "@/types/vocabulary";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Route, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Stage, exampleOf, readingOf, sayWord, useGame, useLater, useSounds } from "./engine";
import { shuffleArray } from "./games.config";

/* ---------- Lật thẻ tìm cặp ---------- */
type Card = { word: VocabWord; vi: boolean };
const PEEK = 3500;

export function MemoryMatch() {
  const g = useGame();
  const ding = useSounds();
  const later = useLater();
  const [cards] = useState<Card[]>(() => shuffleArray(g.words.flatMap((word) => [{ word, vi: false }, { word, vi: true }])));
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [peek, setPeek] = useState(g.level === "easy");
  useEffect(() => {
    if (!peek) return;
    const t = setTimeout(() => setPeek(false), PEEK);
    return () => clearTimeout(t);
  }, [peek]);
  const pairs = g.words.length;
  const flip = (i: number) => {
    if (peek || open.length === 2 || open.includes(i) || done.includes(cards[i].word.id)) return;
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    setTurns(turns + 1);
    const [a, b] = now.map((k) => cards[k]);
    if (a.word.id !== b.word.id) return later(() => setOpen([]), 950);
    later(() => {
      ding(true);
      g.answer(a.word, true);
      sayWord(a.word);
      setOpen([]);
      const all = [...done, a.word.id];
      setDone(all);
      if (all.length < pairs) return;
      // Càng ít lượt lật càng nhiều điểm thưởng
      g.add(Math.max(0, pairs * 3 - (turns + 1)) * 5);
      later(g.finish, 1200);
    }, 350);
  };
  const four = cards.length > 12;
  return (
    <Stage wide footer={<p className="text-center text-[15px] text-ink-2 h-7">{peek ? "Nhớ vị trí các thẻ nhé" : `${turns} lượt, còn ${pairs - done.length} cặp`}</p>}>
      <div className={cn("grid gap-2.5 flex-1 auto-rows-fr sm:gap-3", four ? "grid-cols-4" : "grid-cols-3 sm:grid-cols-4")}>
        {cards.map((c, i) => {
          const ok = done.includes(c.word.id);
          const up = peek || ok || open.includes(i);
          const wrong = open.length === 2 && open.includes(i) && cards[open[0]].word.id !== cards[open[1]].word.id;
          const text = c.vi ? c.word.meaningVi : c.word.headword;
          return (
            <button key={i} type="button" aria-label={up ? text : `Thẻ úp ${i + 1}`} aria-pressed={up} onClick={() => flip(i)} className="relative min-h-[88px] max-h-[190px] [perspective:800px]">
              <span className={cn("absolute inset-0 transition-transform duration-300 [transform-style:preserve-3d]", up && "[transform:rotateY(180deg)]")}>
                <span className="absolute inset-0 flex items-center justify-center rounded-[16px] bg-brand text-on-brand [backface-visibility:hidden] hover:bg-brand-hover">
                  <Route size={26} aria-hidden />
                </span>
                <span
                  className={cn(
                    "absolute inset-0 flex items-center justify-center p-2 rounded-[16px] font-semibold text-center leading-[1.3] break-words [backface-visibility:hidden] [transform:rotateY(180deg)] transition-colors",
                    text.length > 14 || four ? "text-[14px]" : "text-base",
                    ok ? "bg-ok-soft text-ok" : wrong ? "bg-bad-soft text-bad border-2 border-bad" : "bg-surface text-ink border-2 border-brand",
                  )}
                >
                  <span className="min-w-0">
                    <Mixed>{text}</Mixed>
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Stage>
  );
}

/* ---------- Nối nghĩa ---------- */
type Slot = VocabWord | null;
export function MatchingPairs() {
  const g = useGame();
  const ding = useSounds();
  const later = useLater();
  const size = Math.min(g.words.length, { easy: 4, normal: 5, hard: 6 }[g.level]);
  const rest = useRef(g.words.slice(size));
  const [left, setLeft] = useState<Slot[]>(() => g.words.slice(0, size));
  const [right, setRight] = useState<Slot[]>(() => shuffleArray(g.words.slice(0, size)));
  const [sel, setSel] = useState<{ side: 0 | 1; i: number } | null>(null);
  const [flash, setFlash] = useState<{ l: number; r: number; ok: boolean } | null>(null);
  const [n, setN] = useState(0);

  const refill = (l: Slot[], r: Slot[]) => {
    const holes = l.flatMap((x, i) => (x ? [] : [i]));
    // Đợi trống hai chỗ mới thêm cặp, để cặp mới không nằm sẵn cạnh nhau
    if (!rest.current.length || holes.length < Math.min(2, rest.current.length)) return [l, r];
    const add = rest.current.splice(0, holes.length);
    const [nl, nr] = [[...l], [...r]];
    holes.slice(0, add.length).forEach((h, k) => (nl[h] = add[k]));
    const spots = shuffleArray(r.flatMap((x, i) => (x ? [] : [i])));
    add.forEach((w, k) => (nr[spots[k]] = w));
    return [nl, nr];
  };
  const tap = (side: 0 | 1, i: number) => {
    if (flash) return;
    if (side === 0 && left[i]) sayWord(left[i]);
    if (!sel || sel.side === side) return setSel(sel?.side === side && sel.i === i ? null : { side, i });
    const [l, r] = side ? [sel.i, i] : [i, sel.i];
    const ok = left[l]!.id === right[r]!.id;
    ding(ok);
    g.answer(left[l]!, ok);
    setSel(null);
    setFlash({ l, r, ok });
    later(() => {
      setFlash(null);
      if (!ok) return;
      const [nl, nr] = refill(
        left.map((x, k) => (k === l ? null : x)),
        right.map((x, k) => (k === r ? null : x)),
      );
      setLeft(nl);
      setRight(nr);
      setN(n + 1);
      if (nl.every((x) => !x)) g.finish();
    }, ok ? 380 : 600);
  };
  const cell = (side: 0 | 1, w: Slot, i: number) => {
    const on = sel?.side === side && sel.i === i;
    const f = flash && (side ? flash.r : flash.l) === i ? flash : null;
    const text = w ? (side ? w.meaningVi : w.headword) : "";
    return (
      <button
        key={`${side}-${i}-${w?.id ?? "x"}`}
        type="button"
        disabled={!w}
        aria-pressed={on}
        onClick={() => tap(side, i)}
        className={cn(
          "flex items-center justify-center min-h-[64px] sm:min-h-[72px] px-2.5 py-2 rounded-[16px] border-2 font-semibold text-center leading-[1.3] break-words min-w-0 transition",
          text.length > 20 ? "text-[14px]" : "text-base",
          !w ? "border-transparent" : f ? (f.ok ? "bg-ok-soft border-ok text-ok" : "bg-bad-soft border-bad text-bad animate-shake") : on ? "bg-brand-soft border-brand text-brand" : "bg-surface border-line text-ink hover:bg-ground animate-pop",
        )}
      >
        <span className="min-w-0">
          <Mixed>{text}</Mixed>
        </span>
      </button>
    );
  };
  return (
    <Stage footer={<p className="text-center text-[15px] text-ink-2 h-7">{n ? `Nối đúng ${n} trên ${g.words.length} cặp` : "Chạm một từ, rồi chạm nghĩa của nó"}</p>}>
      <div className="grid grid-cols-2 gap-3 sm:my-auto">{left.flatMap((w, i) => [cell(0, w, i), cell(1, right[i], i)])}</div>
    </Stage>
  );
}

/* ---------- Quẹt thẻ ---------- */
const uuidLike = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
export function SwipeCards() {
  const g = useGame();
  const ding = useSounds();
  const later = useLater();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [dx, setDx] = useState(0);
  const [fly, setFly] = useState<0 | 1 | -1>(0);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const w = g.words[i];
  const n = g.words.length;
  const { setNote } = g;
  useEffect(() => setNote(`Thẻ ${i + 1} trên ${n}`), [setNote, i, n]);

  const go = (ok: boolean) => {
    if (fly) return;
    ding(ok);
    g.answer(w, ok);
    // Từ quên vào lịch ôn ngay. Lỗi mạng thì bỏ qua, màn hết ván vẫn liệt kê từ đó.
    if (!ok && authed && uuidLike.test(w.id)) void reviewApi.add(w.id).then(() => qc.invalidateQueries({ queryKey: ["review"] })).catch(() => undefined);
    setFly(ok ? 1 : -1);
    later(() => {
      setFly(0);
      setDx(0);
      setFlip(false);
      if (i + 1 < n) setI(i + 1);
      else g.finish();
    }, 260);
  };
  const key = useRef(go);
  useEffect(() => {
    key.current = go;
  });
  const { paused } = g;
  useEffect(() => {
    if (paused) return;
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") key.current(true);
      else if (e.key === "ArrowLeft") key.current(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [paused]);
  const ex = exampleOf(w);
  const x = fly ? fly * 520 : dx;
  const lean = Math.abs(dx) > 40 ? Math.sign(dx) : 0;
  return (
    <Stage
      top={<Bar value={(i / n) * 100} label="Đã xem" />}
      footer={
        <div className="flex items-center justify-center gap-7.5">
          <IconBtn icon={X} label="Quên" size={64} iconSize={30} className="rounded-[20px] bg-bad-soft text-bad hover:bg-bad-soft hover:brightness-95" onClick={() => go(false)} />
          <IconBtn icon={Check} label="Nhớ" size={64} iconSize={30} className="rounded-[20px] bg-ok-soft text-ok hover:bg-ok-soft hover:brightness-95" onClick={() => go(true)} />
        </div>
      }
    >
      <div className="flex flex-col justify-center flex-1 overflow-x-clip">
        <div className="relative h-[min(400px,56dvh)] mx-2 mb-4">
          {i + 1 < n && <div className="absolute inset-x-3.5 top-3.5 -bottom-3.5 rounded-[28px] bg-line-2" />}
          <div
            key={i}
            role="button"
            tabIndex={0}
            aria-label={flip ? `${w.headword}: ${w.meaningVi}` : `${w.headword}. Chạm để xem nghĩa`}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              setFlip(!flip);
            }}
            onPointerDown={(e) => {
              if (fly) return;
              start.current = e.clientX;
              moved.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (start.current == null) return;
              const d = e.clientX - start.current;
              if (Math.abs(d) > 6) moved.current = true;
              setDx(d);
            }}
            onPointerUp={() => {
              if (start.current == null) return;
              start.current = null;
              if (Math.abs(dx) > 90) return go(dx > 0);
              setDx(0);
              if (!moved.current) setFlip(!flip);
            }}
            onPointerCancel={() => {
              start.current = null;
              setDx(0);
            }}
            style={{ transform: `translateX(${x}px) rotate(${x / 22}deg)`, opacity: fly ? 0 : 1 }}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-3.5 p-7 rounded-[28px] bg-surface border-2 text-center touch-pan-y select-none cursor-grab active:cursor-grabbing shadow-[0_14px_34px_rgba(20,30,70,.10)]",
              lean > 0 ? "border-ok" : lean < 0 ? "border-bad" : "border-line",
              (start.current == null || fly) && "transition-[transform,opacity,border-color] duration-250 animate-pop",
            )}
          >
            <span className="font-heading font-extrabold text-[36px] leading-[1.15] break-words max-w-full">
              <Mixed>{w.headword}</Mixed>
            </span>
            <span className="text-base text-ink-3">{readingOf(w)}</span>
            {flip ? (
              <span className="flex flex-col gap-2 animate-rise">
                <span className="text-[20px] font-semibold text-brand">{w.meaningVi}</span>
                {ex.text && (
                  <span className="text-[15px] leading-[1.55] text-ink-2">
                    <Mixed>{ex.text}</Mixed>
                  </span>
                )}
              </span>
            ) : (
              <span className="text-[15px] text-ink-3">Chạm để xem nghĩa</span>
            )}
            <span className="h-7">{lean > 0 ? <Chip tone="ok" icon={Check}>Nhớ rồi</Chip> : lean < 0 ? <Chip tone="bad" icon={X}>Quên</Chip> : null}</span>
          </div>
          <IconBtn icon={Volume2} label={`Nghe ${w.headword}`} className="absolute right-3 top-3 z-1" onClick={() => sayWord(w)} />
        </div>
      </div>
    </Stage>
  );
}
