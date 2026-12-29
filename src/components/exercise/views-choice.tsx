"use client";

import { Bar, Hanzi } from "@/components/kit";
import { cn } from "@/lib/utils";
import { hasHan } from "@/lib/lang";
import { clock } from "@/hooks/useCountdown";
import { Timer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BD,
  BG,
  Bubble,
  choiceCls,
  Choices,
  Glossed,
  Host,
  Instruction,
  markOf,
  Picture,
  pinyinOf,
  say,
  SlowBtn,
  SOFT,
  SpeakBtn,
  TX,
  useAutoPlay,
  type ViewProps,
} from "./parts";

const keyOf = (a: ViewProps<"E01">["answer"]) => (a && "key" in a ? a.key : undefined);

const PIC_TONES = ["text-bad", "text-brand", "text-amber", "text-violet", "text-ok", "text-plum"];

export function E01({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E01">) {
  const { prompt, options, correctKey } = ex.payload;
  const zh = hasHan(prompt.text);
  const play = () => say(prompt);
  useAutoPlay(ctx, ex.id, play);
  const v = keyOf(answer);
  const pics = options.some((o) => o.imageUrl || o.icon);
  return (
    <>
      <Instruction>{zh ? "Chọn tranh đúng" : <>Đâu là “{prompt.text}”?</>}</Instruction>
      <div className="flex items-center justify-center gap-4.5">
        <SpeakBtn tone={ctx.tone} size={zh ? 60 : 64} onPlay={play} />
        {zh && <Hanzi text={prompt.text} pinyin={pinyinOf(ctx, prompt.reading)} size={42} />}
      </div>
      <div role="group" aria-label="Các lựa chọn" className="grid grid-cols-2 gap-3">
        {options.map((o, i) => (
          <button
            key={o.key}
            type="button"
            data-choice={i + 1}
            aria-pressed={v === o.key}
            disabled={locked}
            onClick={() => {
              setAnswer({ key: o.key });
              if (o.audioUrl || o.ttsText) say({ text: o.text ?? "", ttsText: o.ttsText, audioUrl: o.audioUrl });
            }}
            className={cn("flex flex-col items-center justify-center gap-3 rounded-[20px] text-ink p-3", pics ? "h-42" : "h-24", choiceCls(v === o.key, ctx.tone, markOf(o.key, correctKey, v, locked)))}
          >
            {pics && (
              <span className={PIC_TONES[i % PIC_TONES.length]}>
                <Picture option={o} />
              </span>
            )}
            {o.text && <span className="text-base font-semibold text-center">{o.text}</span>}
          </button>
        ))}
      </div>
    </>
  );
}

export function E02({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E02">) {
  const { prompt, options, correctKey, glosses } = ex.payload;
  const zh = hasHan(prompt.text);
  useAutoPlay(ctx, ex.id, () => prompt.lang !== "vi" && say(prompt));
  return (
    <>
      <Instruction>Câu này nghĩa là gì?</Instruction>
      <Bubble>
        {zh && pinyinOf(ctx, prompt.reading) && !glosses ? (
          <Hanzi text={prompt.text} pinyin={prompt.reading} size={24} />
        ) : (
          <>
            <Glossed text={prompt.text} glosses={glosses} onHint={ctx.onHint} className={zh ? "font-hanzi text-2xl" : undefined} />
            {zh && pinyinOf(ctx, prompt.reading) && <span className="block text-[15px] text-ink-2 pt-1">{prompt.reading}</span>}
          </>
        )}
      </Bubble>
      <Choices options={options} value={keyOf(answer)} onPick={(key) => setAnswer({ key })} tone={ctx.tone} correctKey={correctKey} locked={locked} ctx={ctx} />
    </>
  );
}

export function E06({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E06" | "E15">) {
  const { prompt, options, correctKey } = ex.payload;
  const play = () => say(prompt);
  useAutoPlay(ctx, ex.id, play);
  return (
    <>
      <Instruction>{ex.type === "E15" ? "Chọn pinyin đúng" : "Bạn nghe thấy gì?"}</Instruction>
      <div className="flex flex-col items-center gap-4 py-2">
        <div className="flex items-center gap-4">
          <Host />
          <SpeakBtn tone={ctx.tone} size={96} onPlay={play} />
        </div>
        <SlowBtn onPlay={() => say(prompt, 0.75)} />
        {locked && (
          <p className="text-lg font-semibold text-center">
            {hasHan(prompt.text) ? <Hanzi text={prompt.text} pinyin={prompt.reading} size={26} /> : prompt.text}
          </p>
        )}
      </div>
      <Choices options={options} value={keyOf(answer)} onPick={(key) => setAnswer({ key })} tone={ctx.tone} correctKey={correctKey} locked={locked} ctx={ctx} />
    </>
  );
}

export function E08({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E08">) {
  const p = ex.payload;
  const zh = hasHan(p.prompt.text);
  const k = keyOf(answer);
  const chosen = p.mode === "choice" ? p.options?.find((o) => o.key === k)?.text : undefined;
  const typed = answer && "text" in answer ? answer.text : "";
  const [before, after = ""] = p.prompt.text.split(/_{2,}/);
  const bd = ctx.tone === "plum" ? "border-plum" : "border-brand";
  return (
    <>
      <Instruction>{p.mode === "type" ? "Gõ từ còn thiếu" : "Điền từ còn thiếu"}</Instruction>
      <div className="flex flex-col gap-2.5">
        <p className={cn("font-medium leading-[1.7]", zh ? "font-hanzi text-[26px]" : "text-[22px]")} lang={zh ? "zh-Hans" : "en"}>
          {before}
          {p.mode === "type" ? (
            <input
              aria-label="Từ còn thiếu"
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              disabled={locked}
              value={typed}
              onChange={(e) => setAnswer(e.target.value.trim() ? { text: e.target.value } : null)}
              className={cn("w-35 text-center font-bold bg-transparent outline-none border-b-3", bd, TX[ctx.tone])}
            />
          ) : (
            <span className={cn("inline-block text-center min-w-22.5 px-2 font-bold border-b-3", bd, TX[ctx.tone])}>{chosen ?? "\u00a0"}</span>
          )}
          {after}
        </p>
        {p.prompt.translation && <p className="text-[15px] text-ink-3">{p.prompt.translation}</p>}
      </div>
      {p.mode === "choice" && p.options && (
        <Choices options={p.options} value={k} onPick={(key) => setAnswer({ key })} tone={ctx.tone} correctKey={p.correctKey} locked={locked} ctx={ctx} />
      )}
    </>
  );
}

/** Xáo trộn ổn định theo mã câu để hai cột không thẳng hàng nhau. */
function shuffled<T>(list: T[], seed: string) {
  let h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function E09({ ex, finish, locked, ctx }: ViewProps<"E09">) {
  const { pairs, timeLimitSec, prompt } = ex.payload;
  const limit = timeLimitSec || 45;
  const right = useMemo(() => shuffled(pairs, ex.id), [pairs, ex.id]);
  const [done, setDone] = useState<string[]>([]);
  const [sel, setSel] = useState<{ side: "l" | "r"; key: string } | null>(null);
  const [bad, setBad] = useState<string[]>([]);
  const [left, setLeft] = useState(limit);
  const mistakes = useRef(0);
  const sent = useRef(false);
  const zh = pairs.some((p) => hasHan(p.left));

  useEffect(() => {
    if (locked || done.length === pairs.length) return;
    const t = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [locked, done.length, pairs.length]);

  const pick = (side: "l" | "r", key: string) => {
    if (locked || done.includes(key)) return;
    if (side === "l") {
      const p = pairs.find((x) => x.key === key);
      if (p) say({ text: p.left });
    }
    if (!sel || sel.side === side) return setSel({ side, key });
    if (sel.key === key) {
      const next = [...done, key];
      setDone(next);
      setSel(null);
      if (next.length === pairs.length && !sent.current) {
        sent.current = true;
        const a = { mistakes: mistakes.current, timedOut: left === 0 };
        setTimeout(() => finish(a, { correct: a.mistakes <= 1 }), 450);
      }
    } else {
      mistakes.current++;
      setBad([sel.side + sel.key, side + key]);
      setSel(null);
      setTimeout(() => setBad([]), 450);
    }
  };

  const cell = (side: "l" | "r", key: string, text: string, reading?: string) => {
    const ok = done.includes(key);
    const on = sel?.side === side && sel.key === key;
    const wrong = bad.includes(side + key);
    return (
      <button
        key={side + key}
        type="button"
        aria-pressed={on}
        disabled={ok || locked}
        onClick={() => pick(side, key)}
        className={cn(
          "flex flex-col items-center justify-center min-h-15.5 px-2.5 py-2 rounded-[16px] font-medium text-center w-full leading-[1.3]",
          hasHan(text) ? "font-hanzi text-[28px]" : text.length > 14 ? "text-[15px]" : "text-lg",
          ok
            ? "bg-ok-soft text-ok border-2 border-transparent"
            : wrong
              ? "bg-bad-soft border-2 border-bad text-ink animate-shake"
              : on
                ? `${SOFT[ctx.tone]} ${BD[ctx.tone]} text-ink`
                : "bg-surface border border-line text-ink hover:bg-ground",
        )}
      >
        {text}
        {reading && pinyinOf(ctx, reading) && <span className="text-[13px] text-ink-2 font-sans">{reading}</span>}
      </button>
    );
  };
  const remain = pairs.length - done.length;
  return (
    <>
      <Instruction>{prompt?.text || (zh ? "Ghép chữ với nghĩa" : "Ghép các cặp đúng")}</Instruction>
      <div className="flex items-center gap-3">
        <Timer size={20} aria-hidden />
        <Bar value={(left / limit) * 100} tone="gold" h={10} label="Thời gian còn lại" />
        <span className="font-bold text-[15px] tabular-nums">{clock(left)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">{pairs.map((p) => cell("l", p.key, p.left, p.leftReading))}</div>
        <div className="flex flex-col gap-3">{right.map((p) => cell("r", p.key, p.right))}</div>
      </div>
      <p role="status" className="text-center text-[15px] text-ink-3">
        {remain ? `Còn ${remain} cặp` : "Xong rồi"}
        {left === 0 && remain ? ". Hết giờ thưởng nhanh, cứ ghép tiếp nhé." : ""}
      </p>
    </>
  );
}

export function E12({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E12">) {
  const { dialogue, options, correctKey } = ex.payload;
  const k = keyOf(answer);
  const chosen = options.find((o) => o.key === k);
  const [shown, setShown] = useState(1);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (shown >= dialogue.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), 700);
    return () => clearTimeout(t);
  }, [shown, dialogue.length]);
  useAutoPlay(ctx, ex.id, () => dialogue[0] && say(dialogue[0]));
  const first = dialogue[0]?.speaker;
  return (
    <>
      <Instruction>Chọn câu trả lời hợp lý</Instruction>
      <div className="flex flex-col gap-3">
        {dialogue.slice(0, locked ? dialogue.length : shown).map((d, i) => (
          <div key={i} className="animate-rise">
            <Bubble who={d.speaker} tone="ok" right={d.speaker !== first} partner quiet={now !== i}>
              <button
                type="button"
                onClick={() => {
                  setNow(i);
                  say(d);
                }} className="p-0 bg-transparent text-left text-ink" aria-label={`Nghe: ${d.text}`}>
                {hasHan(d.text) ? <Hanzi text={d.text} pinyin={pinyinOf(ctx, d.reading)} size={22} /> : d.text}
              </button>
            </Bubble>
          </div>
        ))}
        {locked && chosen && (
          <Bubble right>
            <span lang={hasHan(chosen.text) ? "zh-Hans" : "en"}>{chosen.text}</span>
          </Bubble>
        )}
        {locked && chosen?.reaction && (
          <Bubble who={first} tone="ok" partner quiet>
            {chosen.reaction}
          </Bubble>
        )}
      </div>
      <Choices options={options} value={k} onPick={(key) => setAnswer({ key })} tone={ctx.tone} correctKey={correctKey} locked={locked} ctx={ctx} />
    </>
  );
}

const TONE_PATH: Record<string, string> = {
  "1": "M4 14 L56 14",
  "2": "M4 42 L56 12",
  "3": "M4 22 Q26 66 56 14",
  "4": "M4 10 L56 46",
  "5": "M26 30 L34 30",
};
const TONE_NAME: Record<string, string> = { "1": "Thanh 1", "2": "Thanh 2", "3": "Thanh 3", "4": "Thanh 4", "5": "Thanh nhẹ" };

export function toneNumber(s = "") {
  const t = s.normalize("NFD");
  if (/\u0304/.test(t)) return "1";
  if (/\u0301/.test(t)) return "2";
  if (/\u030c/.test(t)) return "3";
  if (/\u0300/.test(t)) return "4";
  return "5";
}
export function ToneCurve({ n, w = 60, h = 52, stroke = 6 }: { n: string; w?: number | string; h?: number; stroke?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 60 56" width={w} height={h} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round">
      <path d={TONE_PATH[n] ?? TONE_PATH["5"]} />
    </svg>
  );
}

export function E14({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E14">) {
  const { prompt, options, correctKey } = ex.payload;
  const play = () => say(prompt);
  useAutoPlay(ctx, ex.id, play);
  const v = keyOf(answer);
  return (
    <>
      <Instruction>Bạn nghe thanh nào?</Instruction>
      <div className="flex flex-col items-center gap-4">
        <SpeakBtn tone="plum" size={96} onPlay={play} />
        <SlowBtn onPlay={() => say(prompt, 0.75)} />
      </div>
      <div role="group" aria-label="Các thanh" className="grid grid-cols-2 gap-3">
        {options.map((o, i) => {
          const label = o.reading ?? o.text ?? "";
          const n = label ? toneNumber(label) : o.key;
          return (
            <button
              key={o.key}
              type="button"
              data-choice={i + 1}
              aria-pressed={v === o.key}
              disabled={locked}
              onClick={() => setAnswer({ key: o.key })}
              className={cn("flex flex-col items-center gap-1.5 py-4 rounded-[20px] text-ink", choiceCls(v === o.key, "plum", markOf(o.key, correctKey, v, locked)))}
            >
              <span className="text-plum flex items-center">
                <ToneCurve n={n} />
              </span>
              <span className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold">{label}</span>
              <span className="text-sm text-ink-2">{TONE_NAME[n]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

export function E18({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E18">) {
  const { prompt, options, correctKey } = ex.payload;
  const v = keyOf(answer);
  const chosen = options.find((o) => o.key === v)?.text;
  const [before, after = ""] = prompt.text.split(/_{2,}|\s_\s/);
  return (
    <>
      <Instruction>Chữ nào điền được vào câu?</Instruction>
      <div className="p-5 rounded-[20px] bg-ground text-center">
        <p lang="zh-Hans" className="font-hanzi text-[28px] leading-[1.6]">
          {before}
          <span className="inline-block min-w-12 text-plum border-b-3 border-plum">{chosen ?? "\u00a0"}</span>
          {after}
        </p>
        {prompt.translation && <p className="text-[15px] text-ink-2 pt-1.5">{prompt.translation}</p>}
      </div>
      <div role="group" aria-label="Các chữ" className="grid grid-cols-3 gap-3">
        {options.map((o, i) => (
          <button
            key={o.key}
            type="button"
            data-choice={i + 1}
            aria-pressed={v === o.key}
            disabled={locked}
            onClick={() => setAnswer({ key: o.key })}
            className={cn("flex flex-col items-center justify-center gap-1 h-33 rounded-[20px] text-ink", choiceCls(v === o.key, "plum", markOf(o.key, correctKey, v, locked)))}
          >
            <span lang="zh-Hans" className="font-hanzi text-[44px] leading-[1.2]">
              {o.text}
            </span>
            {(locked || pinyinOf(ctx, o.reading)) && <span className="text-[15px] text-ink-2">{o.reading}</span>}
          </button>
        ))}
      </div>
    </>
  );
}

export function E19({ ex, answer, setAnswer, locked, ctx }: ViewProps<"E19">) {
  const { prompt, options, correctKey, mode, syllables } = ex.payload;
  const v = keyOf(answer);
  const play = () => say(prompt);
  useAutoPlay(ctx, ex.id, play);
  return (
    <>
      <Instruction>{mode === "ipa" ? "Từ này đọc thế nào?" : "Trọng âm rơi vào đâu?"}</Instruction>
      <div className="flex items-center gap-4">
        <SpeakBtn tone={ctx.tone} size={60} onPlay={play} />
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-heading tracking-[-0.01em] text-balance text-[28px] font-bold break-words">{prompt.text}</span>
          {prompt.translation && <span className="text-[15px] text-ink-2">{prompt.translation}</span>}
        </div>
      </div>
      {mode === "stress" && syllables?.length ? (
        <div role="group" aria-label="Vị trí trọng âm" className="flex flex-col gap-2.5">
          {options.map((o, i) => (
            <button
              key={o.key}
              type="button"
              data-choice={i + 1}
              aria-pressed={v === o.key}
              disabled={locked}
              onClick={() => setAnswer({ key: o.key })}
              className={cn("flex items-center gap-2 min-h-18 px-4 rounded-[16px] text-ink", choiceCls(v === o.key, ctx.tone, markOf(o.key, correctKey, v, locked)))}
              aria-label={`Trọng âm ở ${syllables[i] ?? o.text}`}
            >
              {syllables.map((s, j) => (
                <span key={j} className="flex items-center gap-2">
                  {j > 0 && <span className="text-mute">·</span>}
                  <span className={j === i ? "text-[22px] font-bold" : "text-[17px] text-ink-2"}>{s.toLowerCase()}</span>
                </span>
              ))}
            </button>
          ))}
        </div>
      ) : (
        <Choices options={options} value={v} onPick={(key) => setAnswer({ key })} tone={ctx.tone} correctKey={correctKey} locked={locked} />
      )}
      {(mode === "stress" || locked) && prompt.reading && (
        <div className="p-4 rounded-[16px] bg-ground text-[15px] leading-[1.55] text-ink-2">
          IPA: {prompt.reading} ({ctx.settings.learning.accent === "UK" ? "Anh – Anh" : "Anh – Mỹ"})
        </div>
      )}
    </>
  );
}

export { BG };
