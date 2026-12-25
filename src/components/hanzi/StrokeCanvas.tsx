"use client";

import { cn } from "@/lib/utils";
import type HanziWriter from "hanzi-writer";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

export type StrokeHandle = {
  /** Chạy mẫu thứ tự nét */
  animate: (speed?: number) => void;
  /** Bắt đầu (lại) phần tập viết */
  quiz: () => void;
  setOutline: (on: boolean) => void;
};

const strokeCache = new Map<string, Promise<unknown>>();
export function loadChar(char: string) {
  let p = strokeCache.get(char);
  if (!p) {
    p = fetch(`/hanzi/${encodeURIComponent(char)}`).then((r) => {
      if (!r.ok) throw new Error("no-data");
      return r.json();
    });
    p.catch(() => strokeCache.delete(char));
    strokeCache.set(char, p);
  }
  return p;
}

/** Ô viết chữ Hán có lưới chữ mễ: chạy mẫu nét và chấm từng nét khi tập viết. */
export function StrokeCanvas({
  char,
  mode = "quiz",
  outline = true,
  onStroke,
  onComplete,
  onMissing,
  ref,
  className,
  label,
}: {
  char: string;
  mode?: "quiz" | "show";
  outline?: boolean;
  onStroke?: (done: number, total: number, mistakes: number) => void;
  onComplete?: (mistakes: number) => void;
  onMissing?: () => void;
  ref?: Ref<StrokeHandle>;
  className?: string;
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const cb = useRef({ onStroke, onComplete, onMissing });
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  useEffect(() => {
    cb.current = { onStroke, onComplete, onMissing };
  });

  const startQuiz = (total: number) => {
    let mistakes = 0;
    cb.current.onStroke?.(0, total, 0);
    void writer.current?.quiz({
      showHintAfterMisses: 3,
      onMistake: (d) => {
        mistakes = d.totalMistakes;
      },
      onCorrectStroke: (d) => {
        mistakes = d.totalMistakes;
        cb.current.onStroke?.(d.strokeNum + 1, total, mistakes);
      },
      onComplete: (d) => cb.current.onComplete?.(d.totalMistakes),
    });
  };
  const total = useRef(0);

  useEffect(() => {
    let alive = true;
    const el = box.current;
    if (!el) return;
    setState("loading");
    void (async () => {
      try {
        const [data, mod] = await Promise.all([loadChar(char), import("hanzi-writer")]);
        if (!alive) return;
        el.innerHTML = "";
        const css = getComputedStyle(document.documentElement);
        const c = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
        const size = Math.max(160, Math.round(el.clientWidth));
        total.current = (data as { strokes: string[] }).strokes.length;
        const w = mod.default.create(el, char, {
          width: size,
          height: size,
          padding: Math.round(size * 0.05),
          showOutline: outline,
          showCharacter: mode === "show",
          strokeColor: c("--ink", "#16213F"),
          outlineColor: c("--line", "#d9dfeb"),
          highlightColor: c("--plum", "#8C2F5E"),
          drawingColor: c("--plum", "#8C2F5E"),
          drawingWidth: Math.max(14, Math.round(size / 16)),
          charDataLoader: () => data as never,
        });
        writer.current = w;
        setState("ready");
        if (mode === "quiz") startQuiz(total.current);
      } catch {
        if (alive) {
          setState("missing");
          cb.current.onMissing?.();
        }
      }
    })();
    return () => {
      alive = false;
      writer.current?.cancelQuiz();
      writer.current = null;
      el.innerHTML = "";
    };
    // Đổi chữ hoặc chế độ thì dựng lại ô viết
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, mode]);

  useEffect(() => {
    if (state !== "ready") return;
    if (outline) void writer.current?.showOutline();
    else void writer.current?.hideOutline();
  }, [outline, state]);

  useImperativeHandle(ref, () => ({
    animate: () => {
      const w = writer.current;
      if (!w) return;
      w.cancelQuiz();
      void w.animateCharacter({
        onComplete: () => {
          if (mode === "quiz" && writer.current === w) {
            void w.hideCharacter();
            startQuiz(total.current);
          }
        },
      });
    },
    quiz: () => {
      void writer.current?.hideCharacter();
      startQuiz(total.current);
    },
    setOutline: (on) => void (on ? writer.current?.showOutline() : writer.current?.hideOutline()),
  }));

  return (
    <div className={cn("relative rounded-[24px] border-2 border-line bg-surface overflow-hidden aspect-square w-full", className)} role="img" aria-label={label ?? `Ô viết chữ ${char}`}>
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full" stroke="var(--line)" strokeWidth=".5" strokeDasharray="2 1.6">
        <path d="M50 0V100M0 50H100M0 0L100 100M100 0L0 100" />
      </svg>
      <div ref={box} className="absolute inset-0 touch-none [&>svg]:block" />
      {state === "missing" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center bg-surface">
          <span lang="zh-Hans" className="font-hanzi text-[72px] leading-[1.1]">
            {char}
          </span>
          <span className="text-sm text-ink-3">Chữ này chưa có dữ liệu nét.</span>
        </div>
      )}
    </div>
  );
}
