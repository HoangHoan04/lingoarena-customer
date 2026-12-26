"use client";

import { Btn, RouteLine } from "@/components/kit";
import { Lightbulb } from "lucide-react";
import { useMemo, useState } from "react";
import { Clue, HINT, Keys, Middle, POINTS, Slots, Stage, Tiles, Verdict, lettersOf, pick, useGame, useTurns, useTyping } from "./engine";
import { shuffleArray } from "./games.config";

const isLetter = (c: string) => /[A-Z]/.test(c);

/* ---------- Đoán chữ ---------- */
const LINE = 6;
export function Hangman() {
  const { words } = useGame();
  const t = useTurns(words);
  return <HangmanTurn key={t.i} {...t} />;
}
type Turn = ReturnType<typeof useTurns>;

function HangmanTurn({ word, result, grade, next }: Turn) {
  const { level } = useGame();
  const text = lettersOf(word);
  const need = useMemo(() => [...new Set([...text].filter(isLetter))], [text]);
  const [got, setGot] = useState<string[]>(() => (level === "easy" ? [text[0]] : []));
  const [hints, setHints] = useState(0);
  const wrong = got.filter((c) => !need.includes(c)).length;

  const guess = (c: string, hint = 0) => {
    if (result || got.includes(c)) return;
    const all = [...got, c];
    setGot(all);
    const miss = all.filter((x) => !need.includes(x)).length;
    if (need.every((x) => all.includes(x))) grade(true, Math.max(5, POINTS - (hints + hint) * HINT));
    else if (miss >= LINE) grade(false);
  };
  useTyping({ letter: guess, enter: () => result && next() });
  const hint = () => {
    const left = need.filter((c) => !got.includes(c));
    setHints(hints + 1);
    guess(pick(left), 1);
  };

  return (
    <Stage
      footer={
        result ? (
          <Verdict ok={result.ok} got={result.got} word={word} title={result.ok ? undefined : "Hết lượt đoán"} onNext={next} />
        ) : (
          level !== "hard" && (
            <Btn kind="sec" size={56} block icon={Lightbulb} onClick={hint}>
              Dùng gợi ý, trừ {HINT} điểm
            </Btn>
          )
        )
      }
    >
      <div aria-label={`Sai ${wrong} trên ${LINE} lần`}>
        <RouteLine total={LINE} current={wrong} tone="bad" />
      </div>
      <Middle>
        <Clue>{word.meaningVi}</Clue>
        <Slots
          tone={result ? (result.ok ? "ok" : null) : null}
          cells={[...text].map((c) => (c === " " ? { c, gap: true } : !isLetter(c) ? { c, state: "fixed" } : got.includes(c) ? { c } : result ? { c, state: "bad" } : { c: "" }))}
        />
      </Middle>
      {!result && <Keys onKey={guess} marks={(k) => (!got.includes(k) ? null : need.includes(k) ? "ok" : "bad")} />}
    </Stage>
  );
}

/* ---------- Xáo chữ cái ---------- */
export function Scramble() {
  const { words } = useGame();
  const t = useTurns(words);
  return <ScrambleTurn key={t.i} {...t} />;
}
const LETTERS = [..."ABCDEFGHIKLMNOPRSTUY"];

function ScrambleTurn({ word, result, grade, next }: Turn) {
  const { level } = useGame();
  const text = lettersOf(word);
  const lock = level === "easy" ? 1 : 0;
  const tiles = useMemo(() => {
    const own = [...text].slice(lock);
    const extra = level === "hard" ? [pick(LETTERS), pick(LETTERS)] : [];
    let out = shuffleArray([...own, ...extra]);
    for (let k = 0; k < 8 && out.join("").startsWith(own.join("")); k++) out = shuffleArray(out);
    return out;
  }, [text, lock, level]);
  const [put, setPut] = useState<number[]>([]);
  const n = text.length - lock;
  const spelled = text.slice(0, lock) + put.map((i) => tiles[i]).join("");
  const add = (i: number) => !result && put.length < n && !put.includes(i) && setPut([...put, i]);
  const check = () => put.length === n && grade(spelled === text);
  useTyping({
    letter: (c) => {
      const i = tiles.findIndex((x, k) => x === c && !put.includes(k));
      if (i >= 0) add(i);
    },
    back: () => !result && setPut(put.slice(0, -1)),
    enter: () => (result ? next() : check()),
  });
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} word={word} onNext={next} />
        ) : (
          <Btn size={56} block disabled={put.length < n} onClick={check}>
            Kiểm tra
          </Btn>
        )
      }
    >
      <Middle>
        <Clue>{word.meaningVi}</Clue>
        <Slots tone={result ? (result.ok ? "ok" : "bad") : null} cells={[...text].map((_, i) => ({ c: spelled[i] ?? "", state: i === spelled.length ? "cur" : undefined }))} onCell={(i) => !result && i >= lock && setPut(put.filter((_, k) => k !== i - lock))} />
        <Tiles disabled={!!result} items={tiles.map((c, i) => ({ c, used: put.includes(i) }))} onPick={add} />
      </Middle>
    </Stage>
  );
}

/* ---------- Điền chữ còn thiếu ---------- */
export function MissingLetters() {
  const { words } = useGame();
  const t = useTurns(words);
  return <MissingTurn key={t.i} {...t} />;
}

/** Ưu tiên khuyết ở chỗ hay viết sai: nguyên âm giữa từ, chữ đôi, chữ câm. */
function blanksOf(text: string, count: number) {
  const score = (i: number) => {
    const c = text[i];
    let s = Math.random();
    if ("AEIOU".includes(c)) s += 2;
    if (c === text[i - 1] || c === text[i + 1]) s += 2;
    if (/^(GH|KN|WR|PH|TH|CK)/.test(text.slice(i, i + 2)) || /(GH|CK|PH|TH)$/.test(text.slice(i - 1, i + 1))) s += 1;
    if (i === 0) s -= 3;
    return s;
  };
  return [...text]
    .map((_, i) => ({ i, s: score(i) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, count)
    .map((x) => x.i)
    .sort((a, b) => a - b);
}

function MissingTurn({ word, result, grade, next }: Turn) {
  const { level } = useGame();
  const text = lettersOf(word);
  const [blanks, tiles] = useMemo(() => {
    const b = blanksOf(text, Math.min({ easy: 1, normal: 2, hard: 3 }[level], Math.ceil(text.length / 2)));
    const need = b.map((i) => text[i]);
    const near = shuffleArray([..."AEIOU", ...(need.some((c) => !"AEIOU".includes(c)) ? [..."LRSTNCKG"] : [])]).filter((c) => !need.includes(c));
    return [b, shuffleArray([...need, ...near.slice(0, Math.max(2, 5 - need.length))])];
  }, [text, level]);
  const [put, setPut] = useState<number[]>([]);
  const full = put.length === blanks.length;
  const filled = (i: number) => {
    const k = blanks.indexOf(i);
    return k < 0 ? text[i] : put[k] == null ? "" : tiles[put[k]];
  };
  const add = (i: number) => !result && !full && !put.includes(i) && setPut([...put, i]);
  const check = () => full && grade([...text].every((c, i) => filled(i) === c));
  useTyping({
    letter: (c) => {
      const i = tiles.findIndex((x, k) => x === c && !put.includes(k));
      if (i >= 0) add(i);
    },
    back: () => !result && setPut(put.slice(0, -1)),
    enter: () => (result ? next() : check()),
  });
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} word={word} onNext={next} />
        ) : (
          <Btn size={56} block disabled={!full} onClick={check}>
            Kiểm tra
          </Btn>
        )
      }
    >
      <Middle>
        <Clue>{word.meaningVi}</Clue>
        <Slots
          cells={[...text].map((c, i) => {
            const k = blanks.indexOf(i);
            const x = filled(i);
            return { c: x, state: k < 0 ? "fixed" : result ? (x === c ? "ok" : "bad") : k === put.length ? "cur" : undefined };
          })}
          onCell={(i) => {
            const k = blanks.indexOf(i);
            if (!result && k >= 0 && put[k] != null) setPut(put.slice(0, k));
          }}
        />
        <Tiles disabled={!!result} items={tiles.map((c, i) => ({ c, used: put.includes(i) }))} onPick={add} />
      </Middle>
    </Stage>
  );
}

