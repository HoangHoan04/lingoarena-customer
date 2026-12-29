"use client";

import { Area, Btn, Chip, Hanzi } from "@/components/kit";
import { StrokeCanvas, type StrokeHandle } from "@/components/hanzi/StrokeCanvas";
import { useDebounced } from "@/hooks/useDebounced";
import { hasHan, isZh } from "@/lib/lang";
import { cn } from "@/lib/utils";
import type { ExPayload } from "@/types/v2";
import { Check, Eye, EyeOff, Play, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  BD,
  Bubble,
  Host,
  reactCls,
  Glossed,
  Instruction,
  pinyinOf,
  say,
  SlowBtn,
  SOFT,
  SpeakBtn,
  useAutoPlay,
  type ViewProps,
} from "./parts";

function PromptLine({ prompt, ctx, glosses }: { prompt: ExPayload["E03"]["prompt"]; ctx: ViewProps<"E03">["ctx"]; glosses?: Record<string, string> }) {
  if (hasHan(prompt.text))
    return (
      <div className="flex items-center gap-3.5">
        <SpeakBtn tone={ctx.tone} size={52} onPlay={() => say(prompt)} />
        <div className="min-w-0">
          <Hanzi text={prompt.text} pinyin={pinyinOf(ctx, prompt.reading)} size={26} />
        </div>
      </div>
    );
  return (
    <Bubble>
      <Glossed text={prompt.text} glosses={glosses} onHint={ctx.onHint} />
    </Bubble>
  );
}

/** Sắp xếp ô chữ. Bấm để đưa lên dòng, bấm lại để bỏ xuống, kéo để đổi chỗ. */
export function TileBuilder({ ex, setAnswer, locked, verdict, ctx }: ViewProps<"E03" | "E04">) {
  const { prompt, tiles, glosses } = ex.payload;
  const [used, setUsed] = useState<number[]>([]);
  const drag = useRef<number | null>(null);
  const zh = tiles.some((t) => hasHan(t.text));
  useAutoPlay(ctx, ex.id, () => prompt.lang !== "vi" && say(prompt));

  const apply = (next: number[]) => {
    setUsed(next);
    setAnswer(next.length ? { tiles: next.map((i) => tiles[i].text) } : null);
  };
  const add = (i: number) => {
    if (locked || used.includes(i)) return;
    if (prompt.lang === "vi") say({ text: tiles[i].text });
    apply([...used, i]);
  };

  // Gõ chữ để chọn ô, Backspace để bỏ ô cuối
  const buf = useRef("");
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,[role=dialog]")) return;
      if (e.key === "Backspace") {
        buf.current = "";
        setUsed((u) => {
          const n = u.slice(0, -1);
          setAnswer(n.length ? { tiles: n.map((i) => tiles[i].text) } : null);
          return n;
        });
      } else if (e.key.length === 1 && /[\p{L}']/u.test(e.key)) {
        buf.current += e.key.toLowerCase();
        const free = tiles.map((t, i) => ({ t: t.text.toLowerCase(), i })).filter((x) => !used.includes(x.i));
        const exact = free.find((x) => x.t === buf.current);
        const more = free.some((x) => x.t !== buf.current && x.t.startsWith(buf.current));
        if (exact && !more) {
          buf.current = "";
          apply([...used, exact.i]);
        } else if (!exact && !more) buf.current = "";
      } else if (e.key === " ") {
        const exact = tiles.findIndex((t, i) => !used.includes(i) && t.text.toLowerCase() === buf.current);
        if (exact >= 0) {
          e.preventDefault();
          e.stopImmediatePropagation();
          apply([...used, exact]);
        }
        buf.current = "";
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const tileCls = cn("flex items-center justify-center min-h-12 px-3.5 rounded-[12px] font-medium text-ink bg-surface border border-line shadow-[0_1px_2px_rgba(22,33,63,.10)]", zh ? "font-hanzi text-[22px]" : "text-[17px]");
  return (
    <>
      <Instruction>Dịch câu này</Instruction>
      <PromptLine prompt={prompt} ctx={ctx} glosses={glosses} />
      <div
        role="group"
        aria-label="Câu của bạn"
        className={cn("flex items-center flex-wrap gap-2 items-center content-start", reactCls(verdict))}
        style={{
          minHeight: 122,
          backgroundImage: "linear-gradient(to bottom, transparent 59px, var(--mute) 59px, var(--mute) 60px, transparent 60px)",
          backgroundSize: "100% 61px",
          rowGap: 13,
          paddingTop: 6,
        }}
      >
        {used.map((i, at) => (
          <button
            key={i}
            type="button"
            draggable={!locked}
            disabled={locked}
            aria-label={`Bỏ ô ${tiles[i].text}`}
            onDragStart={() => (drag.current = at)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag.current == null || drag.current === at) return;
              const n = [...used];
              const [m] = n.splice(drag.current, 1);
              n.splice(at, 0, m);
              drag.current = null;
              apply(n);
            }}
            onClick={() => apply(used.filter((x) => x !== i))}
            className={tileCls}
          >
            {tiles[i].text}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Các ô chữ" className="flex items-center flex-wrap justify-center gap-2.5">
        {tiles.map((t, i) => {
          const u = used.includes(i);
          return (
            <button
              key={t.key ?? i}
              type="button"
              disabled={u || locked}
              aria-label={u ? `${t.text}, đã dùng` : t.text}
              onClick={() => add(i)}
              className={u ? cn(tileCls, "bg-line-2 border-transparent shadow-none") : cn(tileCls, "hover:bg-ground")}
            >
              <span className={u ? "invisible" : "flex flex-col items-center"}>
                {t.text}
                {t.reading && pinyinOf(ctx, t.reading) && <span className="text-[13px] text-ink-2 font-sans">{t.reading}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

export function E05({ ex, answer, setAnswer, locked, verdict, ctx }: ViewProps<"E05">) {
  const { prompt, targetLang, aiFallback, glosses } = ex.payload;
  const text = answer && "text" in answer ? answer.text : "";
  const zh = isZh(targetLang);
  return (
    <>
      <Instruction>{`Dịch sang ${targetLang === "vi" ? "tiếng Việt" : zh ? "tiếng Trung" : "tiếng Anh"}`}</Instruction>
      <PromptLine prompt={prompt} ctx={ctx} glosses={glosses} />
      <Area
        label="Bản dịch của bạn"
        autoFocus
        lang={targetLang}
        autoCapitalize="off"
        spellCheck={false}
        disabled={locked}
        value={text}
        onChange={(e) => setAnswer(e.target.value.trim() ? { text: e.target.value } : null)}
        className={cn("min-h-32.5", reactCls(verdict))}
        data-submit
      />
      <p className="text-sm leading-[1.5] text-ink-3">
        {zh ? "Gõ chữ Hán, pinyin có dấu hoặc pinyin số như ni3 hao3 đều được. " : ""}
        {aiFallback && ctx.grade ? "Lệch đáp án mẫu nhưng đúng nghĩa thì AI sẽ chấm lại." : ""}
      </p>
    </>
  );
}

export function E07({ ex, answer, setAnswer, locked, verdict, ctx }: ViewProps<"E07">) {
  const { prompt } = ex.payload;
  const text = answer && "text" in answer ? answer.text : "";
  const play = () => say(prompt);
  useAutoPlay(ctx, ex.id, play);
  return (
    <>
      <Instruction>Gõ lại những gì bạn nghe</Instruction>
      <div className="flex items-center justify-center gap-4">
        <Host size={92} />
        <SpeakBtn tone={ctx.tone} onPlay={play} />
        <SlowBtn onPlay={() => say(prompt, 0.75)} />
      </div>
      <Area
        label="Câu bạn nghe được"
        autoFocus
        lang={prompt.lang}
        autoCapitalize="off"
        spellCheck={false}
        disabled={locked}
        value={text}
        onChange={(e) => setAnswer(e.target.value.trim() ? { text: e.target.value } : null)}
        className={cn("min-h-32.5", reactCls(verdict))}
        data-submit
      />
      <p className="text-sm text-ink-3 leading-[1.5]">Không cần gõ dấu câu. Viết hoa hay viết thường đều được.</p>
    </>
  );
}

export function E16({ ex, finish, locked, ctx }: ViewProps<"E16">) {
  const { char, pinyin, meaningVi, hanViet, guide } = ex.payload;
  const ref = useRef<StrokeHandle>(null);
  const [st, setSt] = useState({ done: 0, total: 0 });
  const [outline, setOutline] = useState(guide === "outline");
  const [missing, setMissing] = useState(false);
  const show = guide === "memory" && !locked;
  useAutoPlay(ctx, ex.id, () => say({ text: char, lang: "zh-Hans" }));
  const info = (
    <>
      <div className="flex items-center gap-3">
        <SpeakBtn tone="plum" size={48} onPlay={() => say({ text: char, lang: "zh-Hans" })} />
        <div className="flex flex-col">
          <span className="font-heading tracking-[-0.01em] text-balance text-2xl lg:text-3xl font-bold">{pinyin}</span>
          <span className="text-sm lg:text-base text-ink-2">{hanViet ? `Hán Việt: ${hanViet}` : meaningVi}</span>
        </div>
      </div>
      <span className="text-[15px] font-semibold text-ink-2" role="status">
        {st.total ? `Nét ${Math.min(st.done + 1, st.total)}/${st.total}` : ""}
      </span>
    </>
  );
  return (
    <>
      <Instruction>
        Viết chữ{" "}
        {show ? null : (
          <span lang="zh-Hans" className="font-hanzi">
            {char}{" "}
          </span>
        )}
        {show ? `“${meaningVi || pinyin}”` : meaningVi ? `(${meaningVi})` : null}
      </Instruction>
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center lg:items-start gap-4.5 lg:gap-8">
        <div className="flex items-center justify-between w-full lg:hidden">{info}</div>
        <StrokeCanvas
          ref={ref}
          char={char}
          outline={outline}
          className="lg:w-100 max-w-100 mx-auto lg:mx-0"
          label={`Ô viết chữ ${meaningVi || pinyin}`}
          onStroke={(done, total) => setSt({ done, total })}
          onComplete={(mistakes) => finish({ completed: true, mistakes })}
          onMissing={() => setMissing(true)}
        />
        <div className="hidden lg:flex lg:flex-col gap-4 min-w-0 flex-1">{info}</div>
      </div>
      {missing ? (
        <Btn kind="plum" onClick={() => finish({ completed: true, mistakes: 0 }, { correct: true })}>
          Bỏ qua chữ này
        </Btn>
      ) : (
        !locked && (
          <div className="flex items-center gap-2.5">
            <Btn kind="sec" size={44} icon={Play} className="flex-1" onClick={() => ref.current?.animate()}>
              Xem lại nét
            </Btn>
            <Btn kind="sec" size={44} icon={outline ? EyeOff : Eye} className="flex-1" onClick={() => setOutline((v) => !v)}>
              {outline ? "Ẩn chữ mờ" : "Hiện chữ mờ"}
            </Btn>
            <Btn kind="txt" size={44} onClick={() => finish({ skipped: true })}>
              Bỏ qua
            </Btn>
          </div>
        )
      )}
    </>
  );
}

export function E17({ ex, setAnswer, locked, ctx }: ViewProps<"E17">) {
  const { given, tiles, target, prompt } = ex.payload;
  const [used, setUsed] = useState<number[]>([]);
  // Số chỗ trống: chữ thường gồm hai phần, nếu đã cho sẵn một phần thì thiếu một
  const slots = Math.max(1, Math.min(tiles.length, (ex.payload.acceptedAnswers[0] ? [...ex.payload.acceptedAnswers[0]].length : 1) || 1));
  const apply = (n: number[]) => {
    setUsed(n);
    setAnswer(n.length ? { tiles: n.map((i) => tiles[i].text) } : null);
  };
  const vertical = given.some((g) => g.position === "top" || g.position === "bottom");
  const lead = given.filter((g) => g.position === "left" || g.position === "top");
  const tail = given.filter((g) => g.position === "right" || g.position === "bottom");
  const Given = ({ t }: { t: string }) => (
    <span lang="zh-Hans" className="flex items-center justify-center size-24 flex-none rounded-[20px] bg-plum-soft border-2 border-plum font-hanzi text-[52px]">
      {t}
    </span>
  );
  const parts = [
    ...lead.map((g) => <Given key={g.text} t={g.text} />),
    ...Array.from({ length: slots }, (_, i) => (
      <button
        key={`s${i}`}
        type="button"
        disabled={locked || used[i] == null}
        aria-label={used[i] == null ? "Ô còn trống" : `Bỏ ${tiles[used[i]].text}`}
        onClick={() => apply(used.filter((_, j) => j !== i))}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const k = Number(e.dataTransfer.getData("text"));
          if (Number.isInteger(k) && !used.includes(k)) apply([...used.slice(0, slots - 1), k]);
        }}
        className={cn(
          "flex items-center justify-center size-24 flex-none rounded-[20px]",
          used[i] == null ? "border-2 border-dashed border-mute bg-ground text-ink-3 text-sm px-2" : "font-hanzi text-[52px] bg-surface border-2 border-plum text-ink",
        )}
      >
        {used[i] == null ? "Chọn bên dưới" : tiles[used[i]].text}
      </button>
    )),
    ...tail.map((g) => <Given key={g.text} t={g.text} />),
  ];
  return (
    <>
      <Instruction>{prompt.text || "Ghép thành chữ"}</Instruction>
      <div className={cn("justify-center gap-3.5 items-center", vertical ? "flex flex-col" : "flex items-center")}>
        {parts.map((p, i) => (
          <span key={i} className={cn("items-center gap-3.5", vertical ? "flex flex-col" : "flex items-center")}>
            {i > 0 && <Plus size={20} aria-hidden />}
            {p}
          </span>
        ))}
        {locked && (
          <>
            <span className="text-2xl text-ink-3">=</span>
            <span lang="zh-Hans" className="font-hanzi text-[52px]">
              {target}
            </span>
          </>
        )}
      </div>
      {ex.payload.hint && <p className="text-center text-[15px] leading-[1.55] text-ink-2">{ex.payload.hint}</p>}
      <div role="group" aria-label="Các bộ phận chữ" className="grid grid-cols-3 gap-3">
        {tiles.map((t, i) => {
          const on = used.includes(i);
          return (
            <button
              key={t.key ?? i}
              type="button"
              lang="zh-Hans"
              data-choice={i + 1}
              aria-pressed={on}
              draggable={!locked}
              disabled={locked}
              onDragStart={(e) => e.dataTransfer.setData("text", String(i))}
              onClick={() => apply(on ? used.filter((x) => x !== i) : [...used.slice(0, slots - 1), i])}
              className={cn("flex items-center justify-center h-21 rounded-[18px] font-hanzi text-[38px] text-ink", on ? `${SOFT.plum} ${BD.plum}` : "bg-surface border border-line hover:bg-ground")}
            >
              {t.text}
            </button>
          );
        })}
      </div>
    </>
  );
}

const words = (t: string) =>
  hasHan(t) ? [...t].filter((c) => /[\u3400-\u9fff]/.test(c)).length : t.trim().split(/\s+/).filter(Boolean).length;

export function E20({ ex, setAnswer, locked, ctx }: ViewProps<"E20">) {
  const { prompt, points, minWords, maxWords } = ex.payload;
  const key = `la-draft-${ex.id}`;
  const [text, setText] = useState(() => (typeof window === "undefined" ? "" : (localStorage.getItem(key) ?? "")));
  const saved = useDebounced(text, 600);
  const zh = ctx.tone === "plum";
  const n = words(text);
  useEffect(() => {
    if (saved) localStorage.setItem(key, saved);
  }, [saved, key]);
  useEffect(() => {
    setAnswer(n >= minWords ? { text } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, minWords]);
  const unit = zh ? "chữ" : "từ";
  return (
    <>
      <Instruction>{prompt.text}</Instruction>
      {points?.length > 0 && (
        <div className="flex items-center flex-wrap gap-2">
          {points.map((p) => (
            <Chip key={p} tone="mute">
              {p}
            </Chip>
          ))}
        </div>
      )}
      <Area
        label="Bài viết"
        autoFocus
        lang={zh ? "zh-Hans" : "en"}
        disabled={locked}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-60"
      />
      <div className="flex items-center flex-wrap justify-between gap-2 text-sm">
        <span className={n > maxWords ? "text-bad" : "text-ink-3"}>
          {n} {unit}
          {n < minWords ? `, cần thêm ${minWords - n}` : n > maxWords ? `, dài hơn ${n - maxWords} ${unit}` : ", đủ độ dài"}
        </span>
        {saved && saved === text && (
          <span className="flex items-center gap-1.5 text-ok font-semibold">
            <Check size={16} aria-hidden />
            Đã lưu nháp
          </span>
        )}
      </div>
    </>
  );
}
