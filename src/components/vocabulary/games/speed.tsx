"use client";

import { Bar, Btn, Field } from "@/components/kit";
import { hasHan } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { dictApi } from "@/services/v2";
import type { VocabWord } from "@/types/vocabulary";
import { Flag } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Answers, Big, Middle, POINTS, Stage, Verdict, exampleOf, sayWord, useCountdown, useGame, useLater, useSounds, useTurns, useTyping } from "./engine";
import { shuffleArray } from "./games.config";
import { SHORT_WORDS } from "./ladder";
import { CheckBtn, markFor, others } from "./quiz";

/* ---------- Đua 60 giây ---------- */
const RACE = 60;
export function SpeedRound() {
  const g = useGame();
  const ding = useSounds();
  const later = useLater();
  const queue = useRef<VocabWord[]>([]);
  const deal = () => {
    if (!queue.current.length) queue.current = shuffleArray(g.pool);
    const word = queue.current.shift()!;
    const back = g.level === "hard" && Math.random() < 0.5;
    return { word, back, items: shuffleArray([word, ...others(word, g.pool, { easy: 1, normal: 1, hard: 3 }[g.level])]) };
  };
  const [q, setQ] = useState(deal);
  const [k, setK] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [flash, setFlash] = useState("");
  const [left, setLeft] = useCountdown(RACE, true, "dua", g.finish);
  const { setClock } = g;
  const sec = Math.ceil(left);
  useEffect(() => setClock(sec), [setClock, sec]);
  useEffect(() => () => setClock(null), [setClock]);
  const right = q.items.indexOf(q.word);
  const answer = (i: number) => {
    if (sel != null || left <= 0) return;
    const ok = i === right;
    ding(ok);
    // Cùng một từ có thể gặp lại nên mỗi câu có mã riêng
    g.answer({ ...q.word, id: `${q.word.id}#${k}` }, ok, POINTS / 4);
    const d = ok ? 2 : g.level === "easy" ? 0 : -3;
    setLeft((x) => Math.max(0.1, Math.min(RACE, x + d)));
    setFlash(ok ? "+2 giây" : d ? "−3 giây" : "Chưa đúng");
    setSel(i);
    later(() => {
      setSel(null);
      setK(k + 1);
      setQ(deal());
    }, ok ? 260 : 900);
  };
  return (
    <Stage
      top={<Bar value={(left / RACE) * 100} tone={left < 15 ? "bad" : "brand"} h={12} label="Thời gian còn lại" />}
      footer={<p className="text-center text-base font-semibold h-7">{g.streak > 1 ? `Chuỗi đúng ${g.streak}` : "Trả lời càng nhiều càng tốt"}</p>}
    >
      <Middle>
        <div className="relative w-full flex justify-center">
          <Big key={k} className="text-[40px] animate-pop">
            {q.back ? q.word.meaningVi : q.word.headword}
          </Big>
          {sel != null && <span className={cn("absolute -top-9 text-base font-bold animate-rise", sel === right ? "text-ok" : "text-bad")}>{flash}</span>}
        </div>
        <Answers items={q.items.map((w) => (q.back ? w.headword : w.meaningVi))} marks={(i) => markFor(i, right, sel, sel != null)} disabled={sel != null} onPick={answer} />
      </Middle>
    </Stage>
  );
}

/* ---------- Xếp thành câu ---------- */
/** Các khối từ của câu ví dụ, bỏ dấu chấm cuối câu. */
export const tokensOf = (w: VocabWord) => exampleOf(w).text.replace(/[.!]+$/, "").split(/\s+/).filter(Boolean);
export const canBuild = (w: VocabWord) => {
  const n = tokensOf(w).length;
  return !hasHan(exampleOf(w).text) && !!exampleOf(w).vi && n >= 3 && n <= 10;
};

export function BuildSentence() {
  const { words } = useGame();
  const t = useTurns(words, "Câu");
  return <BuildTurn key={t.i} {...t} />;
}

function BuildTurn({ word, result, grade, next }: ReturnType<typeof useTurns>) {
  const { level, pool } = useGame();
  const want = useMemo(() => tokensOf(word), [word]);
  const tiles = useMemo(() => {
    const low = new Set(want.map((x) => x.toLowerCase()));
    const extra = shuffleArray(pool.filter((w) => w.id !== word.id).flatMap(tokensOf))
      .map((x) => x.replace(/[,?;:]/g, ""))
      .filter((x) => !low.has(x.toLowerCase()) && !/^[A-Z]/.test(x));
    return shuffleArray([...want, ...[...new Set(extra)].slice(0, { easy: 0, normal: 2, hard: 4 }[level])]);
  }, [want, pool, word, level]);
  const [put, setPut] = useState<number[]>([]);
  const check = () => put.length > 0 && grade(put.map((i) => tiles[i]).join(" ") === want.join(" "));
  useTyping({ letter: () => {}, back: () => !result && setPut(put.slice(0, -1)), enter: () => (result ? next() : check()) });
  const chip = "h-12 px-4 rounded-[12px] text-[17px] font-semibold transition active:scale-95";
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} mute title={result.ok ? undefined : "Câu đúng là"} onNext={next}>
            <p className="text-[17px] font-semibold leading-[1.5]">{exampleOf(word).text}</p>
          </Verdict>
        ) : (
          <CheckBtn disabled={!put.length} onClick={check} />
        )
      }
    >
      <Middle className="items-stretch gap-6.5">
        <p className="text-[20px] font-semibold leading-[1.5]">{exampleOf(word).vi}</p>
        <div className={cn("flex flex-wrap content-start gap-2 min-h-[118px] pb-3 border-b", result ? (result.ok ? "border-ok" : "border-bad animate-shake") : "border-line")}>
          {put.map((i, k) => (
            <button
              key={i}
              type="button"
              disabled={!!result}
              onClick={() => setPut(put.filter((x) => x !== i))}
              className={cn(chip, "animate-pop", !result ? "bg-brand-soft text-brand" : tiles[i] === want[k] ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}
            >
              {tiles[i]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 min-h-[118px] content-start">
          {tiles.map((x, i) => {
            const used = put.includes(i);
            return (
              <button key={i} type="button" disabled={used || !!result} aria-hidden={used} onClick={() => setPut([...put, i])} className={cn(chip, "border-2", used ? "bg-line-2 border-line-2 text-transparent" : "bg-surface border-line text-ink enabled:hover:border-brand")}>
                {x}
              </button>
            );
          })}
        </div>
      </Middle>
    </Stage>
  );
}

/* ---------- Nối chữ ---------- */
export const CHAIN_TURNS = 8;
type Said = { text: string; mine: boolean };
const plain = (w: string): VocabWord => ({ id: `noi-${w}`, headword: w, meaningVi: "", partOfSpeech: "", definitionEn: "" });

export function WordChain() {
  const g = useGame();
  const ding = useSounds();
  const later = useLater();
  const secs = { easy: 25, normal: 15, hard: 10 }[g.level];
  const deck = useMemo(() => new Map(g.pool.map((w) => [w.headword.trim().toLowerCase(), w])), [g.pool]);
  const all = useMemo(() => [...new Set([...deck.keys(), ...SHORT_WORDS])], [deck]);
  /** Máy ưu tiên từ trong bộ thẻ, và tránh từ kết thúc bằng chữ khó nối. */
  const reply = (letter: string, used: string[]) => {
    const can = (w: string) => !used.includes(w) && (!letter || w[0] === letter) && all.filter((x) => x[0] === w.at(-1) && x !== w && !used.includes(x)).length >= 4;
    const own = shuffleArray([...deck.keys()]).find(can);
    return own ?? shuffleArray(all).find(can);
  };
  const [said, setSaid] = useState<Said[]>(() => [{ text: reply("", []) ?? "ticket", mine: false }]);
  const [turn, setTurn] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [wait, setWait] = useState<"" | "check" | "bot">("");
  const list = useRef<HTMLDivElement>(null);
  const letter = said.at(-1)!.text.at(-1)!;
  const { setNote } = g;
  useEffect(() => setNote(`Lượt ${Math.min(turn + 1, CHAIN_TURNS)} trên ${CHAIN_TURNS}`), [setNote, turn]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [said.length]);

  const pass = (now: Said[]) => {
    setSaid(now);
    setText("");
    setError("");
    if (turn + 1 >= CHAIN_TURNS) {
      setWait("bot");
      return later(g.finish, 900);
    }
    setWait("bot");
    later(() => {
      const w = reply(now.at(-1)!.text.at(-1)!, now.map((x) => x.text));
      if (!w) return g.finish();
      setSaid([...now, { text: w, mine: false }]);
      setTurn(turn + 1);
      setWait("");
    }, 800);
  };
  const [left] = useCountdown(secs, !wait, turn, () => {
    const w = reply(letter, said.map((x) => x.text));
    ding(false);
    if (!w) return g.finish();
    g.answer(deck.get(w) ?? plain(w), false);
    setError("");
    pass([...said, { text: w, mine: true }]);
  });
  const send = async () => {
    const w = text.trim().toLowerCase();
    if (!w || wait) return;
    const bad = (m: string) => {
      ding(false);
      setError(m);
    };
    if (w[0] !== letter) return bad(`Từ phải bắt đầu bằng ${letter.toUpperCase()}.`);
    if (!/^[a-z]{2,}$/.test(w)) return bad("Chỉ dùng một từ, không dấu và không khoảng trắng.");
    if (said.some((x) => x.text === w)) return bad("Từ này đã dùng rồi.");
    if (!all.includes(w)) {
      setWait("check");
      const hit = await dictApi.lookup(w, "en").catch(() => null);
      setWait("");
      if (hit?.text?.toLowerCase() !== w) return bad(`Không tìm thấy “${w}” trong từ điển.`);
    }
    ding(true);
    // Dùng từ trong bộ đang học được thưởng thêm
    g.answer(deck.get(w) ?? plain(w), true, deck.has(w) ? POINTS + 20 : POINTS);
    pass([...said, { text: w, mine: true }]);
  };
  return (
    <Stage
      top={<Bar value={(left / secs) * 100} tone={left < 5 ? "bad" : "brand"} h={10} label="Thời gian của lượt" />}
      footer={
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Field
            label={`Từ bắt đầu bằng ${letter.toUpperCase()}`}
            value={text}
            error={error}
            autoFocus
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            readOnly={wait === "bot"}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            className="h-14 text-[18px] font-semibold"
          />
          <div className="flex gap-2.5">
            <Btn type="submit" size={56} className="flex-1" disabled={!text.trim() || wait === "bot"} loading={wait === "check"}>
              Kiểm tra
            </Btn>
            <Btn kind="sec" size={56} icon={Flag} className="px-4" disabled={!turn} onClick={g.finish}>
              Dừng
            </Btn>
          </div>
        </form>
      }
    >
      <div ref={list} className="flex flex-col flex-1 basis-0 min-h-[180px] overflow-y-auto no-scrollbar">
        <div className="flex flex-col gap-3 my-auto py-2">
          {said.map((x, i) => (
            <div key={i} className={cn("flex animate-rise", x.mine && "justify-end")}>
              <button
                type="button"
                aria-label={`${x.mine ? "Bạn" : "Máy"}: ${x.text}. Nghe`}
                onClick={() => sayWord(deck.get(x.text) ?? plain(x.text))}
                className={cn("flex items-center h-12 px-4.5 rounded-[16px] text-[18px] font-semibold", x.mine ? "bg-brand text-on-brand" : "bg-line-2 text-ink")}
              >
                {x.text.slice(0, -1)}
                <b className={x.mine ? "text-gold" : "text-bad"}>{x.text.slice(-1)}</b>
              </button>
            </div>
          ))}
          {wait === "bot" && said.at(-1)!.mine && turn + 1 < CHAIN_TURNS && (
            <span className="flex items-center gap-1.5 h-12 w-fit px-4.5 rounded-[16px] bg-line-2" aria-label="Máy đang nghĩ">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2 rounded-full bg-ink-3 animate-bounce" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </span>
          )}
        </div>
      </div>
    </Stage>
  );
}
