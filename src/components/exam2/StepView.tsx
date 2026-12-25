"use client";

import { Area, Bar, Card, Chip, Hanzi, IconBtn, Mixed, Segmented, type BarTone, type Tone } from "@/components/kit";
import { AudioPlayer } from "@/components/media/AudioPlayer";
import { AnswerInput, matchingSides, typeOf } from "@/components/question/AnswerInput";
import type { Recording } from "@/lib/exercise/recorder";
import { hasHan } from "@/lib/lang";
import type { Exam } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { countWords } from "@/lib/writingDraft";
import type { GradeResult, PracticeAnswer } from "@/types/question";
import { ALargeSmall, Check, ChevronDown, ChevronUp, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { Q, Slot, Step } from "./data";
import { Recorder, type SpeakAnswer } from "./Recorder";

type Ctx = { answers: Record<string, PracticeAnswer>; set: (id: string, a: PracticeAnswer) => void; exam?: Exam; heard?: string[]; onHeard?: (k: string) => void; strict?: boolean; results?: Record<string, GradeResult | null>; upload?: (id: string, r: Recording) => Promise<SpeakAnswer> };
const strs = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : String((x as { text?: string }).text ?? ""))).filter(Boolean) : []);
const Han = ({ children, size = 26 }: { children: string; size?: number }) => (hasHan(children) ? <Hanzi text={children} size={size} /> : <Mixed>{children}</Mixed>);

/** Ảnh đề: một tranh, hoặc nhiều tranh đặt cạnh nhau có đánh chữ cái. */
function Pictures({ q }: { q: Q }) {
  const imgs = strs((q.contentJson as { images?: unknown })?.images);
  const list = imgs.length ? imgs : q.imageUrl ? [q.imageUrl] : [];
  if (!list.length) return null;
  return (
    <div className={cn("grid gap-4", list.length > 2 ? "grid-cols-3 sm:grid-cols-5" : list.length === 2 && "grid-cols-2")}>
      {list.map((src, i) => (
        <figure key={src} className="flex flex-col items-center gap-2 m-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={`Tranh ${list.length > 1 ? "ABCDEFGH"[i] : "của đề bài"}`} className="w-full rounded-[20px] border border-line-2 object-cover max-h-90" />
          {list.length > 1 && <figcaption className="font-bold">{"ABCDEFGH"[i]}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

function Sound({ id, url, script, c, tone }: { id: string; url?: string | null; script?: string | null; c: Ctx; tone?: Tone }) {
  const max = c.exam?.code === "APTIS" || c.exam?.code === "HSK" ? 2 : 1;
  const used = c.heard?.filter((h) => h === id).length ?? 0;
  if (!c.strict) return <Card className="p-4.5"><AudioPlayer url={url} script={script} compact /></Card>;
  return (
    <Card className="p-4.5 flex flex-wrap items-center justify-between gap-3">
      <AudioPlayer key={used} url={url} script={script} once compact onEnd={() => used + 1 < max && c.onHeard?.(id)} />
      <Chip tone={tone ?? "mute"}>{used + 1 < max ? "Được nghe hai lần" : max > 1 ? "Lần nghe cuối" : "Chỉ nghe một lần"}</Chip>
    </Card>
  );
}

/** Xếp câu, xếp chữ thành thứ tự đúng. Dùng nút lên xuống nên bàn phím làm được. */
function Order({ q, value, onChange }: { q: Q; value?: PracticeAnswer; onChange: (a: PracticeAnswer) => void }) {
  const { left } = matchingSides(q);
  const order = value?.pairs ? [...left].sort((a, b) => Number(value.pairs![a.key]) - Number(value.pairs![b.key])) : left;
  const move = (i: number, d: number) => {
    const n = [...order];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    onChange({ pairs: Object.fromEntries(n.map((x, k) => [x.key, String(k + 1)])) });
  };
  return (
    <ol className="flex flex-col gap-2.5">
      {order.map((x, i) => (
        <li key={x.key} className="flex items-center gap-2.5 sm:gap-3.5 p-3 sm:p-3.5 rounded-[16px] bg-surface border-2 border-line">
          <span className="flex items-center justify-center size-8 flex-none rounded-[8px] bg-brand-soft text-brand font-bold flex-none">{i + 1}</span>
          <span className="text-[17px] leading-[1.5] min-w-0 flex-1">
            <Han>{x.content}</Han>
          </span>
          <IconBtn icon={ChevronUp} label={`Đưa lên: ${x.content}`} disabled={i === 0} onClick={() => move(i, -1)} />
          <IconBtn icon={ChevronDown} label={`Đưa xuống: ${x.content}`} disabled={i === order.length - 1} onClick={() => move(i, 1)} />
        </li>
      ))}
    </ol>
  );
}

/** Ghép các mảnh chữ thành câu (HSK viết, phần 1). */
function Tiles({ tiles, value, onChange }: { tiles: string[]; value?: PracticeAnswer; onChange: (a: PracticeAnswer) => void }) {
  const zh = tiles.some((t) => hasHan(t));
  const [picked, setPicked] = useState<number[]>(() => {
    const left = tiles.map((t, i) => ({ t, i }));
    let rest = value?.value ?? "";
    const out: number[] = [];
    while (rest) {
      const k = left.findIndex((x) => rest.startsWith(x.t));
      if (k < 0) break;
      rest = rest.slice(left[k].t.length).trimStart();
      out.push(left.splice(k, 1)[0].i);
    }
    return out;
  });
  const put = (p: number[]) => {
    setPicked(p);
    const text = p.map((i) => tiles[i]).join(zh ? "" : " ");
    onChange({ value: text, blanks: [text] });
  };
  const cls = "h-13 px-4.5 rounded-[12px] border-2 text-[22px] font-semibold";
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center flex-wrap gap-2.5 min-h-18 p-3 rounded-[18px] border-2 border-line bg-surface" aria-label="Câu của bạn">
        {picked.map((i) => (
          <button key={i} type="button" onClick={() => put(picked.filter((x) => x !== i))} className={cn(cls, "bg-plum-soft text-plum border-transparent font-hanzi")}>
            {tiles[i]}
          </button>
        ))}
      </div>
      <div className="flex items-center flex-wrap gap-2.5">
        {tiles.map((t, i) =>
          picked.includes(i) ? null : (
            <button key={i} type="button" onClick={() => put([...picked, i])} className={cn(cls, "bg-surface border-line font-hanzi")}>
              {t}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/** Ô trả lời theo dạng câu của phòng thi. */
function ExamAnswer({ slot, c, wide }: { slot: Slot; c: Ctx; wide?: boolean }) {
  const s = slot;
  const { q } = s;
  const v = c.answers[s.id];
  const set = (a: PracticeAnswer) => c.set(s.id, a);
  const res = c.results?.[s.id];
  const type = typeOf(q);
  const j = (q.contentJson ?? {}) as { layout?: string; tiles?: unknown };
  if (type === "MATCHING" && j.layout === "order" && !res) return <Order q={q} value={v} onChange={set} />;
  if (type === "FILL_BLANK" && strs(j.tiles).length && !res) return <Tiles tiles={strs(j.tiles)} value={v} onChange={set} />;
  if (type === "TRUE_FALSE_NG" && !res) {
    const has = q.options?.length ? q.options.map((o) => ({ value: o.optionKey, label: o.content || o.optionKey })) : null;
    if (c.exam?.code === "HSK" || (has && has.length === 2))
      return (
        <div className="grid grid-cols-2 gap-3">
          {(has ?? [
            { value: "TRUE", label: "Đúng" },
            { value: "FALSE", label: "Sai" },
          ]).map((o, i) => {
            const on = (v?.optionKey ?? v?.value) === o.value;
            const Icon = i ? X : Check;
            return (
              <button key={o.value} type="button" aria-pressed={on} onClick={() => set({ optionKey: o.value, value: o.value })} className={cn("flex items-center justify-center gap-2.5 h-15 rounded-[16px] text-[17px] font-bold border-2", on ? "bg-plum border-plum text-on-brand" : "bg-surface border-line")}>
                <Icon size={22} aria-hidden />
                {o.label}
              </button>
            );
          })}
        </div>
      );
    return (
      <Segmented
        label={q.prompt}
        value={String(v?.optionKey ?? v?.value ?? "")}
        onChange={(k) => set({ optionKey: k, value: k })}
        items={
          has ?? [
            { value: "TRUE", label: "TRUE" },
            { value: "FALSE", label: "FALSE" },
            { value: "NOT_GIVEN", label: "NOT GIVEN" },
          ]
        }
      />
    );
  }
  // Nghe tranh: đề thật không in lựa chọn, chỉ có chữ cái
  const letters = type === "SINGLE_CHOICE" && q.options?.length && q.options.every((o) => !o.content?.trim() || o.content.trim().toUpperCase() === o.optionKey);
  if (letters && !res)
    return (
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${q.options!.length}, 1fr)` }}>
        {q.options!.map((o) => {
          const on = v?.optionKey === o.optionKey;
          return (
            <button key={o.optionKey} type="button" aria-pressed={on} onClick={() => set({ optionKey: o.optionKey })} className={cn("h-15 rounded-[16px] font-heading tracking-[-0.01em] text-balance text-[22px] font-bold border-2", on ? "bg-brand text-on-brand border-brand" : "bg-surface border-line text-ink")}>
              {o.optionKey}
            </button>
          );
        })}
      </div>
    );
  return <AnswerInput question={q} value={v} onChange={set} result={res} disabled={!!res} compact={!wide} />;
}

function Essay({ slot: s, c }: { slot: Slot; c: Ctx }) {
  const { q } = s;
  const text = c.answers[s.id]?.text ?? "";
  const n = hasHan(text) ? [...text].filter((x) => hasHan(x)).length : countWords(text);
  const min = Number(q.minWords) || 0;
  const max = Number(q.maxWords) || 0;
  return (
    <div className="flex flex-col gap-3.5 min-w-0 flex-1">
      <label htmlFor={`w-${s.id}`} className="text-[15px] font-semibold">
        Bài làm
      </label>
      <textarea id={`w-${s.id}`} value={text} spellCheck={false} onChange={(e) => c.set(s.id, { text: e.target.value })} className={cn("w-full min-w-0 flex-1 p-5 rounded-[18px] bg-surface border border-line text-[17px] leading-[1.7] text-ink", min > 60 || !min ? "min-h-90" : "min-h-40")} />
      <div className="flex items-center justify-between gap-3 text-[15px]">
        <span className="font-semibold">{n} từ</span>
        <span className="min-w-0 flex-1 max-w-60">{min > 0 && <Bar value={(n / min) * 100} tone={n >= min ? "ok" : "brand"} />}</span>
        <span className="text-ink-2">{min ? `Yêu cầu: ${max ? `${min} đến ${max}` : min} từ` : "Viết đủ ý theo đề"}</span>
      </div>
    </div>
  );
}

const Split = ({ a, b, tab, labels }: { a: ReactNode; b: ReactNode; tab?: [string, (v: string) => void]; labels?: [string, string] }) => (
  <>
    {tab && labels && (
      <div className="p-3 bg-surface border-b border-line-2 lg:hidden sticky top-16 z-10">
        <Segmented value={tab[0]} onChange={tab[1]} items={[{ value: "a", label: labels[0] }, { value: "b", label: labels[1] }]} />
      </div>
    )}
    <div className="grid min-w-0 flex-1 lg:grid-cols-2">
      <div className={cn("flex flex-col gap-4.5 p-4.5 sm:p-8 bg-surface lg:border-r border-line-2 lg:h-[calc(100dvh-140px)] lg:overflow-y-auto", tab && tab[0] !== "a" && "hidden lg:flex")}>{a}</div>
      <div className={cn("flex flex-col gap-5.5 p-4.5 sm:p-8 lg:h-[calc(100dvh-140px)] lg:overflow-y-auto", tab && tab[0] !== "b" && "hidden lg:flex")}>{b}</div>
    </div>
  </>
);
const SIZES = ["text-[17px]", "text-xl", "text-[15px]"];

export function StepView({ step, c, siblings, onJump }: { step: Step; c: Ctx; siblings?: Step[]; onJump?: (s: Step) => void }) {
  const [tab, setTab] = useState("a");
  const [size, setSize] = useState(0);
  const [doc, setDoc] = useState(0);
  const { slots, group: g } = step;
  const first = slots[0];
  const type = typeOf(first.q);
  const tone = (c.exam?.tone ?? "brand") as Tone & BarTone;
  const text = g?.passageText?.trim();
  const audio = g?.audioUrl || slots.find((s) => s.q.audioUrl)?.q.audioUrl;
  const listening = !!audio || g?.stimulusType?.includes("audio");
  // Bài đọc đôi, ba: các văn bản cách nhau bằng một dòng ---
  const docs = useMemo(() => (text ?? "").split(/\n\s*-{3,}\s*\n/).filter(Boolean), [text]);
  const j = (first.q.contentJson ?? {}) as { prepSeconds?: number; speakSeconds?: number; points?: unknown; center?: string; speaker?: string; taskLabel?: string };
  const sound = listening && <Sound id={g?.audioUrl ? g.id : first.id} url={audio} c={c} tone={tone} />;

  if (type === "ESSAY") {
    const small = Number(first.q.maxWords || first.q.minWords || 999) <= 60;
    const lead = (
      <>
        {!small && siblings && siblings.length > 1 && (
          <Segmented
            label="Chọn bài"
            value={String(siblings.indexOf(step))}
            onChange={(v) => onJump?.(siblings[Number(v)])}
            items={siblings.map((x, i) => ({ value: String(i), label: ((x.slots[0].q.contentJson ?? {}) as { taskLabel?: string }).taskLabel ?? `Bài ${i + 1}` }))}
          />
        )}
        {j.speaker && <Chip tone={tone}>{j.speaker}</Chip>}
        <h1 className="text-lg font-bold leading-[1.55] whitespace-pre-line">
          <Han>{first.q.prompt}</Han>
        </h1>
        <Pictures q={first.q} />
        {text && <div className="p-5 rounded-[18px] bg-ground text-[17px] leading-[1.7] whitespace-pre-line">{text}</div>}
        {first.q.instructions && <p className="text-base leading-[1.6] text-ink-2">{first.q.instructions}</p>}
      </>
    );
    return small ? (
      <div className="flex flex-col gap-5 p-4.5 sm:p-8 w-full mx-auto max-w-205">
        {lead}
        <Essay slot={first} c={c} />
      </div>
    ) : (
      <Split a={lead} b={<Essay slot={first} c={c} />} />
    );
  }

  if (type === "AUDIO_RECORD") {
    const secs = Number(j.speakSeconds) || Math.round((Number(first.q.timeLimitMin) || 1) * 60);
    const prep = Number(j.prepSeconds ?? (secs >= 90 ? 60 : 30));
    const points = strs(j.points);
    return (
      <div className="flex flex-col gap-6 p-4.5 sm:p-8 w-full mx-auto max-w-270">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.35] whitespace-pre-line">
          <Han size={30}>{first.q.prompt}</Han>
        </h1>
        {sound}
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <div className="flex flex-col gap-4">
            {text && <p className="p-5 rounded-[18px] bg-surface border border-line-2 text-lg leading-[1.7] whitespace-pre-line">{text}</p>}
            <Pictures q={first.q} />
            {points.length > 0 && (
              <div className="grid grid-cols-2 gap-3.5">
                {points.map((x, i) => (
                  <div key={i} className={cn("flex items-center justify-center text-center p-4 min-h-21 rounded-[18px] text-[17px] font-semibold leading-[1.4]", i === points.length - 1 && points.length === 4 ? "bg-surface border-2 border-line" : "bg-amber-soft text-amber")}>
                    {x}
                  </div>
                ))}
                {j.center && <div className="col-span-2 flex items-center justify-center h-16 rounded-[18px] bg-amber text-on-brand text-lg font-bold">{j.center}</div>}
              </div>
            )}
            {first.q.instructions && <p className="text-base leading-[1.6] text-ink-2 whitespace-pre-line">{first.q.instructions}</p>}
            {prep >= 45 && <Area label="Ghi chú khi chuẩn bị" rows={3} placeholder="Chỉ mình bạn thấy, không chấm" />}
          </div>
          <Recorder key={first.id} prompt={first.q.prompt} prep={prep} seconds={secs} tone={tone} value={c.answers[first.id] as SpeakAnswer} onChange={(a) => c.set(first.id, a)} onUpload={c.upload && ((r) => c.upload!(first.id, r))} />
        </div>
      </div>
    );
  }

  const head = (s: Slot, big?: boolean) => {
    const letterOnly = !s.q.prompt.trim();
    return letterOnly ? null : (
      <h2 className={cn("font-semibold leading-[1.5]", big ? "text-xl sm:text-[22px] font-medium leading-[1.6]" : "text-[17px]")}>
        {!big && `${s.no}. `}
        <Han>{s.q.prompt}</Han>
      </h2>
    );
  };
  const list = slots.map((s) => (
    <div key={s.id} className="flex flex-col gap-3">
      {head(s)}
      <Pictures q={s.q} />
      <ExamAnswer slot={s} c={c} />
      {c.results?.[s.id]?.explanation && <p className="p-3.5 rounded-[14px] bg-brand-soft text-[15px] leading-[1.55]">{c.results[s.id]!.explanation}</p>}
    </div>
  ));

  if (text && !listening)
    return (
      <Split
        tab={[tab, setTab]}
        labels={["Văn bản", "Câu hỏi"]}
        a={
          <>
            <div className="flex items-center justify-between gap-2.5">
              {docs.length > 1 ? (
                <div className="min-w-0 flex-1">
                  <Segmented label="Văn bản" value={String(doc)} onChange={(v) => setDoc(Number(v))} items={docs.map((_, i) => ({ value: String(i), label: `Văn bản ${i + 1}` }))} />
                </div>
              ) : (
                <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold">{g?.title}</h1>
              )}
              <IconBtn icon={ALargeSmall} label="Cỡ chữ" onClick={() => setSize((size + 1) % 3)} />
            </div>
            {g?.imageUrl && <Pictures q={{ ...first.q, imageUrl: g.imageUrl, contentJson: null }} />}
            <div className={cn("leading-[1.75] whitespace-pre-line", SIZES[size])}>
              <Mixed>{docs[doc] ?? text}</Mixed>
            </div>
          </>
        }
        b={
          <>
            {g?.instructions && <p className="text-base font-semibold leading-[1.5]">{g.instructions}</p>}
            {list}
          </>
        }
      />
    );

  if (slots.length > 1)
    return (
      <div className="flex flex-col gap-5.5 p-4.5 sm:p-8 w-full mx-auto max-w-300">
        {sound}
        {g?.imageUrl && !text && <Pictures q={{ ...first.q, imageUrl: g.imageUrl, contentJson: null }} />}
        {(g?.instructions || g?.title) && <p className="text-[17px] font-semibold leading-[1.5]">{g.instructions || g.title}</p>}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4.5 items-start">
          {list.map((x, i) => (
            <Card key={slots[i].id}>{x}</Card>
          ))}
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-6 p-4.5 sm:p-8 sm:pt-10 w-full mx-auto max-w-190">
      {sound}
      <Pictures q={g?.imageUrl && !first.q.imageUrl ? { ...first.q, imageUrl: g.imageUrl } : first.q} />
      {(first.q.instructions || (listening && first.q.imageUrl)) && <p className="text-[17px] font-semibold leading-[1.5]">{first.q.instructions || "Nghe rồi chọn câu tả đúng bức tranh."}</p>}
      {head(first, true)}
      <ExamAnswer slot={first} c={c} wide />
      {c.results?.[first.id]?.explanation && <p className="p-4 rounded-[16px] bg-brand-soft text-base leading-[1.6]">{c.results[first.id]!.explanation}</p>}
    </div>
  );
}
