"use client";

import { Btn, Chip, Field, IconBtn, Notice, Wave, useMounted } from "@/components/kit";
import { hasHan } from "@/lib/lang";
import { canListen, listenOnce } from "@/lib/listen";
import { stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { Mic, Turtle, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Answers, Big, Middle, Stage, Verdict, distance, lettersOf, readingOf, same, sayWord, useGame, useTurns, useTyping } from "./engine";
import { shuffleArray } from "./games.config";
import { SHORT_WORDS } from "./ladder";
import { CheckBtn, markFor, others } from "./quiz";

type Turn = ReturnType<typeof useTurns>;

/** Nút loa lớn, tự đọc một lần khi sang từ mới. */
function Speaker({ word, slow }: Pick<Turn, "word"> & { slow?: boolean }) {
  useEffect(() => {
    const t = setTimeout(() => sayWord(word), 250);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [word]);
  return (
    <div className="flex items-center gap-3.5">
      <button type="button" aria-label="Nghe" onClick={() => sayWord(word)} className="flex items-center justify-center size-[84px] rounded-[20px] bg-brand text-on-brand transition hover:bg-brand-hover active:scale-95">
        <Volume2 size={38} aria-hidden />
      </button>
      {slow && <IconBtn icon={Turtle} label="Nghe chậm" size={64} iconSize={28} className="rounded-[16px] bg-brand-soft text-brand hover:bg-brand-soft hover:brightness-95" onClick={() => sayWord(word, 0.75)} />}
    </div>
  );
}

/* ---------- Nghe gõ lại ---------- */
export function ListenType() {
  const { words } = useGame();
  const t = useTurns(words);
  return <TypeTurn key={t.i} {...t} />;
}

function TypeTurn({ word, result, grade, next }: Turn) {
  const { level } = useGame();
  const [text, setText] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const check = () => text.trim() && grade(same(text, word.headword));
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} word={word} title={!result.ok && distance(lettersOf(word), text.trim().toUpperCase()) === 1 ? "Gần đúng, sai một chữ" : undefined} onNext={next} />
        ) : (
          <CheckBtn disabled={!text.trim()} onClick={check} />
        )
      }
    >
      <Middle>
        <Speaker word={word} slow={level !== "hard"} />
        {level === "easy" && <p className="text-[18px] text-ink-2 text-center">{word.meaningVi}</p>}
        <form
          className="w-full"
          onSubmit={(e) => {
            e.preventDefault();
            if (!result) check();
          }}
        >
          <Field
            ref={ref}
            label="Từ bạn nghe được"
            value={text}
            readOnly={!!result}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            className={cn("h-14 text-[19px] font-semibold", result && (result.ok ? "border-ok text-ok" : "border-bad text-bad line-through"))}
          />
        </form>
      </Middle>
    </Stage>
  );
}

/* ---------- Nghe chọn từ ---------- */
export function ListenChoose() {
  const { words } = useGame();
  const t = useTurns(words, "Câu");
  return <HearTurn key={t.i} {...t} />;
}

function HearTurn({ word, result, grade, next }: Turn) {
  const { level, pool } = useGame();
  const items = useMemo(() => {
    const me = lettersOf(word);
    // Mức vừa và khó lấy từ viết gần giống để dễ nhầm
    const near = (w: { headword: string }) => distance(me, w.headword.toUpperCase()) / Math.max(me.length, w.headword.length) + (w.headword[0]?.toUpperCase() === me[0] ? -0.25 : 0);
    // Bộ thẻ ít khi có đủ từ gần âm, nên với từ ngắn lấy thêm từ thông dụng cùng độ dài
    const extra = level === "easy" || me.length > 5 ? [] : [...SHORT_WORDS].filter((w) => distance(me, w.toUpperCase()) === 1).map((w) => ({ ...word, id: `gan-${w}`, headword: w, meaningVi: w }));
    return shuffleArray([word, ...others(word, [...pool, ...extra], level === "hard" ? 5 : 3, level === "easy" ? undefined : near)]);
  }, [word, pool, level]);
  const [sel, setSel] = useState<number | null>(null);
  const right = items.indexOf(word);
  const check = () => sel != null && grade(sel === right);
  useTyping({ letter: () => {}, enter: () => (result ? next() : check()) });
  return (
    <Stage footer={result ? <Verdict {...result} word={word} onNext={next} /> : <CheckBtn disabled={sel == null} onClick={check} />}>
      <Middle>
        <Speaker word={word} slow={level === "easy"} />
        <Answers cols={2} items={items.map((w) => w.headword)} marks={(i) => markFor(i, right, sel, !!result)} disabled={!!result} onPick={setSel} />
      </Middle>
    </Stage>
  );
}

/* ---------- Thử thách phát âm ---------- */
const LAST = "lingoarena:game-say";
const lastScores = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(LAST) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
};
const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** Độ khớp giữa chữ máy nghe được và từ cần nói. */
const match = (heard: string, want: string) => {
  const w = clean(want);
  const best = [heard, ...heard.split(/\s+/)].map((x) => 1 - distance(clean(x), w) / Math.max(clean(x).length, w.length, 1));
  return Math.round(Math.max(0, ...best) * 100);
};
const PASS = { easy: 60, normal: 75, hard: 90 };

export function SayIt() {
  const { words } = useGame();
  const t = useTurns(words);
  return <SayTurn key={t.i} {...t} last={t.i + 1 >= words.length} />;
}

function SayTurn({ word, result, grade, next, last }: Turn & { last: boolean }) {
  const { level, finish, paused } = useGame();
  const ready = useMounted();
  const able = ready && canListen();
  const [state, setState] = useState<"idle" | "on">("idle");
  const [heard, setHeard] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState("");
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  useEffect(() => {
    if (paused) {
      stop.current();
      setState("idle");
    }
  }, [paused]);
  const before = ready ? lastScores()[word.headword] : undefined;

  const listen = () => {
    stopSpeaking();
    setHeard("");
    setNote("");
    setState("on");
    stop.current = listenOnce(hasHan(word.headword) ? "zh-CN" : "en-US", {
      partial: setHeard,
      end: (text, error) => {
        setState("idle");
        if (!text) {
          setNote(
            error === "not-allowed" || error === "service-not-allowed"
              ? "Trình duyệt đang chặn micro. Mở quyền micro cho trang này rồi thử lại."
              : error === "network"
                ? "Cần có mạng để nhận dạng giọng nói."
                : "Chưa nghe thấy gì. Bạn nói to hơn một chút nhé.",
          );
          return;
        }
        setHeard(text);
        const pc = match(text, word.headword);
        const top = Math.max(pc, score ?? 0);
        setScore(top);
        const n = tries + 1;
        setTries(n);
        try {
          localStorage.setItem(LAST, JSON.stringify({ ...lastScores(), [word.headword]: top }));
        } catch {
          /* Trình duyệt chặn lưu trữ thì bỏ qua */
        }
        if (pc >= PASS[level]) grade(true, Math.round(pc * 0.4));
        else if (n >= 3) grade(false);
      },
    });
  };
  const on = state === "on";
  return (
    <Stage
      footer={
        result ? (
          <Verdict {...result} word={word} title={`${score} điểm, máy nghe được “${heard}”`} onNext={next} />
        ) : (
          <>
            {able && (
              <Btn
                kind={on ? "ok" : "pri"}
                size={56}
                block
                icon={Mic}
                onClick={() => {
                  if (!on) return listen();
                  stop.current();
                  setState("idle");
                }}
              >
                {on ? "Đang nghe" : tries ? `Nói lại, còn ${3 - tries} lần` : "Bấm để nói"}
              </Btn>
            )}
            <Btn kind="txt" size={48} block onClick={last ? finish : next}>
              Bỏ qua từ này
            </Btn>
          </>
        )
      }
    >
      <Middle>
        <div className="flex flex-col items-center gap-3">
          <Big className="text-[42px]">{word.headword}</Big>
          <span className="text-[18px] text-ink-3">{readingOf(word)}</span>
          {level !== "hard" && <span className="text-[17px] text-ink-2">{word.meaningVi}</span>}
        </div>
        {score != null && !result ? <Chip tone="bad">{score} điểm, thử lại nhé</Chip> : before != null && !result ? <Chip tone="amber">Lần trước {before} điểm</Chip> : null}
        <IconBtn icon={Volume2} label="Nghe mẫu" size={52} iconSize={24} className="bg-brand-soft text-brand" onClick={() => sayWord(word)} />
        <div className={cn("w-full px-5 flex", on && "animate-pulse")}>
          <Wave bars={28} tone="ok" h={52} done={on || result ? 0.7 : 0} />
        </div>
        {heard && !result && <p className="text-[17px] text-ink-2">“{heard}”</p>}
        {note && <Notice tone="bad">{note}</Notice>}
        {ready && !able && <Notice tone="gold">Trình duyệt này chưa nhận dạng được giọng nói. Bạn mở bằng Chrome hoặc Edge để chơi trò này.</Notice>}
      </Middle>
    </Stage>
  );
}
