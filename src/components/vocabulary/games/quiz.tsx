"use client";

import { Bar, Btn, Mixed } from "@/components/kit";
import { hasHan } from "@/lib/lang";
import { cn } from "@/lib/utils";
import type { VocabWord } from "@/types/vocabulary";
import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Answers, Big, Middle, Stage, Verdict, exampleOf, readingOf, useCountdown, useGame, useLater, useTurns, useTyping, type Mark } from "./engine";
import { shuffleArray } from "./games.config";

type Turn = ReturnType<typeof useTurns>;

/** `count` từ khác với từ đang hỏi, không trùng chữ và không trùng nghĩa. Có `near` thì lấy từ gần nhất trước. */
export function others(word: VocabWord, pool: VocabWord[], count: number, near?: (w: VocabWord) => number) {
  const seen = new Set([word.headword.toLowerCase(), word.meaningVi.toLowerCase()]);
  let list = shuffleArray(pool);
  if (near) list = list.map((w) => ({ w, d: near(w) })).sort((a, b) => a.d - b.d).map((x) => x.w);
  const out: VocabWord[] = [];
  for (const w of list) {
    if (out.length === count) break;
    const [h, m] = [w.headword.toLowerCase(), w.meaningVi.toLowerCase()];
    if (w.id === word.id || seen.has(h) || seen.has(m)) continue;
    seen.add(h).add(m);
    out.push(w);
  }
  return out;
}

export const markFor = (i: number, right: number, sel: number | null, done: boolean): Mark => (!done ? (sel === i ? "on" : null) : i === right ? "ok" : i === sel ? "bad" : "dim");

export const CheckBtn = ({ disabled, onClick }: { disabled: boolean; onClick: () => void }) => (
  <Btn size={56} block disabled={disabled} onClick={onClick}>
    Kiểm tra
  </Btn>
);

/* ---------- Bốn đáp án ---------- */
export function FourChoices() {
  const { words } = useGame();
  const t = useTurns(words, "Câu");
  return <ChoiceTurn key={t.i} {...t} />;
}

function ChoiceTurn({ word, result, grade, next }: Turn) {
  const { level, pool } = useGame();
  // Mức khó hỏi ngược từ nghĩa sang từ
  const back = level === "hard";
  const items = useMemo(() => shuffleArray([word, ...others(word, pool, level === "easy" ? 2 : 3)]), [word, pool, level]);
  const [sel, setSel] = useState<number | null>(null);
  const right = items.indexOf(word);
  const check = () => sel != null && grade(sel === right);
  useTyping({ letter: () => {}, enter: () => (result ? next() : check()) });
  return (
    <Stage footer={result ? <Verdict {...result} word={word} onNext={next} /> : <CheckBtn disabled={sel == null} onClick={check} />}>
      <Middle>
        <div className="flex flex-col items-center gap-2">
          <Big>{back ? word.meaningVi : word.headword}</Big>
          {!back && <span className="text-[17px] text-ink-3">{readingOf(word)}</span>}
        </div>
        <Answers items={items.map((w) => (back ? w.headword : w.meaningVi))} marks={(i) => markFor(i, right, sel, !!result)} disabled={!!result} onPick={setSel} />
      </Middle>
    </Stage>
  );
}

/* ---------- Điền vào câu ---------- */
/** Vị trí của từ trong câu ví dụ, tính cả đuôi số nhiều hoặc chia thì. */
export function blankAt(w: VocabWord): { before: string; hit: string; after: string } | null {
  const s = exampleOf(w).text;
  const h = w.headword.trim();
  if (!s || !h) return null;
  if (hasHan(h)) {
    const i = s.indexOf(h);
    return i < 0 ? null : { before: s.slice(0, i), hit: h, after: s.slice(i + h.length) };
  }
  const esc = h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`\\b${esc}(s|es|d|ed|ing)?\\b`, "i").exec(s);
  return m ? { before: s.slice(0, m.index), hit: m[0], after: s.slice(m.index + m[0].length) } : null;
}

export function FillSentence() {
  const { words } = useGame();
  const t = useTurns(words, "Câu");
  return <FillTurn key={t.i} {...t} />;
}

function FillTurn({ word, result, grade, next }: Turn) {
  const { level, pool } = useGame();
  const items = useMemo(() => shuffleArray([word, ...others(word, pool, level === "easy" ? 1 : 3)]), [word, pool, level]);
  const [sel, setSel] = useState<number | null>(null);
  const right = items.indexOf(word);
  const b = blankAt(word)!;
  const check = () => sel != null && grade(sel === right);
  useTyping({ letter: () => {}, enter: () => (result ? next() : check()) });
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} word={{ ...word, exampleEn: "", exampleVi: "", examples: [] }} onNext={next} />
        ) : (
          <CheckBtn disabled={sel == null} onClick={check} />
        )
      }
    >
      <Middle>
        <div className="flex flex-col gap-3">
          <p className="text-[22px] font-semibold leading-[1.6] text-center text-balance">
            <Mixed>{b.before}</Mixed>
            <span className={cn("inline-block min-w-24 px-2 mx-0.5 border-b-[3px] leading-[1.3]", result ? (result.ok ? "text-ok border-ok" : "text-bad border-bad") : sel != null ? "text-brand border-brand" : "border-ink-3")}>
              <Mixed>{result ? b.hit : sel != null ? items[sel].headword : "\u00a0"}</Mixed>
            </span>
            <Mixed>{b.after}</Mixed>
          </p>
          {(result || level !== "hard") && <p className="text-base leading-[1.55] text-ink-2 text-center">{exampleOf(word).vi}</p>}
        </div>
        <Answers cols={2} items={items.map((w) => w.headword)} marks={(i) => markFor(i, right, sel, !!result)} disabled={!!result} onPick={setSel} />
      </Middle>
    </Stage>
  );
}

/* ---------- Đúng hay sai ---------- */
export function TrueFalse() {
  const { words } = useGame();
  const t = useTurns(words, "Câu");
  return <TrueTurn key={t.i} {...t} />;
}

function TrueTurn({ i, word, result, grade, next }: Turn) {
  const { level, pool } = useGame();
  const later = useLater();
  const shown = useMemo(() => (Math.random() < 0.5 ? word : (others(word, pool, 1)[0] ?? word)), [word, pool]);
  const truth = shown === word;
  const secs = { easy: 0, normal: 8, hard: 3 }[level];
  const [late, setLate] = useState(false);
  const answer = (yes: boolean) => {
    if (result) return;
    const ok = yes === truth;
    grade(ok);
    if (ok) later(next, 900);
  };
  const [left] = useCountdown(secs, !result, i, () => {
    setLate(true);
    grade(false);
  });
  useTyping({
    letter: (c) => {
      if (c === "D") answer(true);
      if (c === "S") answer(false);
    },
    enter: () => result && !result.ok && next(),
  });
  return (
    <Stage
      top={secs > 0 && <Bar value={(left / secs) * 100} tone={left < 1.5 ? "bad" : "brand"} h={10} label="Thời gian còn lại" />}
      footer={
        result && !result.ok ? (
          <Verdict ok={false} word={word} title={late ? "Hết giờ" : truth ? "Cặp này đúng" : "Cặp này sai"} onNext={next} />
        ) : (
          <div className="flex gap-2.5">
            <Btn kind="bad" size={56} icon={X} className="flex-1" disabled={!!result} onClick={() => answer(false)}>
              Sai
            </Btn>
            <Btn kind="ok" size={56} icon={Check} className="flex-1" disabled={!!result} onClick={() => answer(true)}>
              Đúng
            </Btn>
          </div>
        )
      }
    >
      <div className={cn("flex flex-col items-center justify-center gap-4 flex-1 max-h-[560px] my-auto w-full p-6 rounded-[28px] border-2 transition-colors", result ? (result.ok ? "border-ok bg-ok-soft animate-pop" : "border-bad bg-bad-soft animate-shake") : "border-line-2")}>
        <Big>{word.headword}</Big>
        <span className="text-base text-ink-3">{readingOf(word)}</span>
        <p className="text-[22px] leading-[1.4] text-center text-balance">{shown.meaningVi}</p>
        {result?.ok && <span className="text-[17px] font-bold text-ok">+{result.got}</span>}
      </div>
    </Stage>
  );
}
