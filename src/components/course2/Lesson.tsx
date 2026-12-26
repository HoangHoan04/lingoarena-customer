"use client";

import { Area, Av, Btn, Card, Empty, ErrorState, GuestGate, H1, H2, IconBtn, ListRow, Mixed, P, Skeleton, Tabs, errorMessage, isNotReady, useMounted } from "@/components/kit";
import { Room, Stage } from "@/components/shell";
import { Link, useRouter } from "@/i18n/routing";
import { extractYoutubeId } from "@/lib/youtube";
import { safeHtml } from "@/lib/safe-html";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { courseApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { LessonBlock, LessonNote, LessonQuestion, VideoCourse, VideoLesson } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Download, FileText, Lock, Trash2, Volume2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FilePlayer, YoutubePlayer, clock, type PlayerRef } from "./Player";
import { blocksOf, isDone, learnHref, lessonsOf, metaOf, progressOf, useCourse, useSaveProgress } from "./data";

const str = (v: unknown) => (typeof v === "string" ? v : "");
type QuizQ = { prompt: string; options: { optionKey?: string; content: string; isCorrect?: boolean }[]; explanation?: string };
const quizOf = (l?: VideoLesson) =>
  blocksOf(l, "QUIZ")
    .flatMap((b) => (b.contentJson?.questions as QuizQ[]) ?? [])
    .filter((x) => x.prompt && x.options?.some((o) => o.isCorrect));

function Block({ b, slot }: { b: LessonBlock; slot: string }) {
  const c = b.contentJson ?? {};
  const title = str(c.title);
  const type = b.blockType.toUpperCase();
  if (type === "TEXT" || type === "MARKDOWN") {
    const html = str(c.html);
    if (html) return <div className="rich text-base leading-[1.65]" dangerouslySetInnerHTML={{ __html: safeHtml(html) }} />;
    const text = str(c.markdown) || str(c.text) || str(c.content);
    return text ? <p className="text-base leading-[1.65] whitespace-pre-line">{text}</p> : null;
  }
  if (type === "IMAGE")
    return str(c.url) ? (
      <figure className="flex flex-col gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={str(c.url)} alt={str(c.alt) || title} className="w-full rounded-[16px]" />
        {title && <figcaption className="text-sm text-ink-2">{title}</figcaption>}
      </figure>
    ) : null;
  if (type === "CALLOUT")
    return (
      <div className="flex flex-col gap-1.5 p-4.5 rounded-[16px] bg-gold-soft">
        {title && <b className="text-base">{title}</b>}
        <p className="text-base leading-[1.6]">{str(c.text)}</p>
      </div>
    );
  if (type === "VOCABULARY_LIST") {
    const words = (c.words as { id?: string; title: string; note?: string }[]) ?? [];
    return (
      <div className="flex flex-col gap-1">
        <H2>{title || "Từ trong bài"}</H2>
        {words.map((w) => (
          <div key={w.id ?? w.title} className="flex items-center gap-2.5 py-2 border-b border-line-2">
            <IconBtn icon={Volume2} label={`Nghe ${w.title}`} onClick={() => speak(w.title, /[\u4e00-\u9fff]/.test(w.title) ? "zh-Hans" : "en")} />
            <b className="text-base">
              <Mixed>{w.title}</Mixed>
            </b>
            <span className="text-[15px] text-ink-2 min-w-0 flex-1">{w.note}</span>
            {w.id && (
              <Link href={`/vocabulary/words/${w.id}`} className="text-[15px] font-semibold text-brand">
                Xem từ
              </Link>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (type === "GRAMMAR_BOX")
    return (
      <div className="flex flex-col gap-2 p-4.5 rounded-[16px] bg-violet-soft">
        {title && <b className="text-[17px]">{title}</b>}
        {str(c.formula) && <code className="font-body text-base font-semibold">{str(c.formula)}</code>}
        {str(c.meaningVi) && <p className="text-[15px] leading-[1.55]">{str(c.meaningVi)}</p>}
        {str(c.structureId) && (
          <Link href={`/grammar/${str(c.structureId)}`} className="text-[15px] font-semibold text-brand">
            Xem điểm ngữ pháp
          </Link>
        )}
      </div>
    );
  // Khối nghe thứ hai trở đi nằm trong phần tóm tắt
  if (type === "AUDIO" && slot === "text" && str(c.url)) return <audio controls src={str(c.url)} className="w-full" aria-label={title || "Bài nghe"} />;
  return null;
}

/* Ghi chú theo mốc thời gian, lưu theo tài khoản. */
const oldNotes = (key: string): LessonNote[] => {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]") as LessonNote[];
  } catch {
    return [];
  }
};
function Notes({ lessonId, player }: { lessonId: string; player: React.RefObject<PlayerRef | null> }) {
  const qc = useQueryClient();
  const toast = useToastStore((x) => x.addToast);
  const [text, setText] = useState("");
  const key = ["lesson-notes", lessonId];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => {
      const notes = await courseApi.notes(lessonId);
      // Bản cũ lưu ghi chú trên máy: đưa lên tài khoản một lần rồi bỏ
      const local = `la-note-${lessonId}`;
      const old = oldNotes(local).filter((x) => !notes.some((n) => n.at === x.at));
      if (!old.length) return notes;
      const all = await courseApi.saveNotes(lessonId, [...notes, ...old].sort((a, b) => a.t - b.t).slice(0, 200));
      localStorage.removeItem(local);
      return all;
    },
  });
  const save = useMutation({
    mutationFn: (x: LessonNote[]) => courseApi.saveNotes(lessonId, x),
    onSuccess: (r) => qc.setQueryData(key, r),
    onError: (e) => toast(errorMessage(e, "Chưa lưu được ghi chú."), "error"),
  });
  const list = q.data ?? [];
  const full = list.length >= 200;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return (
    <Card className="flex flex-col gap-3.5">
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || !q.data || full || save.isPending) return;
          const note = { t: Math.floor(player.current?.time() ?? 0), text: text.trim(), at: Date.now() };
          save.mutate([...list, note].sort((a, b) => a.t - b.t), { onSuccess: () => setText("") });
        }}
      >
        <Area label="Ghi chú tại chỗ đang xem" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} hint={full ? "Bài này đã đủ 200 ghi chú. Xóa bớt để ghi thêm." : "Chỉ bạn thấy ghi chú này."} />
        <div>
          <Btn type="submit" size={44} disabled={!text.trim() || !q.data || full} loading={save.isPending}>
            Lưu ghi chú
          </Btn>
        </div>
      </form>
      {list.map((n) => (
        <div key={n.at} className="flex items-center items-start gap-3 py-2.5 border-b border-line-2 last:border-0">
          <Btn kind="sec" size={40} onClick={() => player.current?.seek(n.t)}>
            {clock(n.t)}
          </Btn>
          <p className="min-w-0 flex-1 text-base leading-[1.55] whitespace-pre-line pt-1.5">
            {n.text}
          </p>
          <IconBtn icon={Trash2} label="Xóa ghi chú" disabled={save.isPending} onClick={() => save.mutate(list.filter((x) => x !== n))} />
        </div>
      ))}
    </Card>
  );
}

const day = (t: string) => new Date(t).toLocaleDateString("vi-VN");
function Asks({ lessonId, rows }: { lessonId: string; rows: LessonQuestion[] }) {
  const qc = useQueryClient();
  const toast = useToastStore((x) => x.addToast);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<{ id: string; text: string } | null>(null);
  const key = ["lesson-asks", lessonId];
  const ask = useMutation({
    mutationFn: (x: { content: string; parentId?: string }) => courseApi.ask(lessonId, x.content, x.parentId),
    onSuccess: (list, x) => {
      if (x.parentId) setReply(null);
      else setText("");
      qc.setQueryData(key, list);
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được câu hỏi."), "error"),
  });
  const drop = useMutation({
    mutationFn: courseApi.removeQuestion,
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast(errorMessage(e, "Chưa xóa được."), "error"),
  });
  const line = (m: LessonQuestion, sub?: boolean) => (
    <div key={m.id} className={cn("flex items-center items-start gap-3", sub && "pl-8")}>
      <Av name={m.person.name} src={m.person.avatarUrl} size={36} />
      <div className="flex flex-col gap-1 min-w-0 flex-1">
        <span className="text-sm">
          <b>{m.person.name}</b> <span className="text-ink-3">{day(m.createdAt)}</span>
        </span>
        <p className="text-base leading-[1.55] whitespace-pre-line">{m.content}</p>
      </div>
      {m.isMine && <IconBtn icon={Trash2} label="Xóa câu của bạn" disabled={drop.isPending} onClick={() => drop.mutate(m.id)} />}
    </div>
  );
  return (
    <Card className="flex flex-col gap-3.5">
      <Area label="Hỏi về bài này" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      <div>
        <Btn size={44} disabled={!text.trim() || ask.isPending} onClick={() => ask.mutate({ content: text.trim() })}>
          Gửi câu hỏi
        </Btn>
      </div>
      {!rows.length && <P>Chưa có ai hỏi. Bạn hỏi câu đầu tiên nhé.</P>}
      {rows.map((r) => (
        <div key={r.id} className="flex flex-col gap-2.5 py-3 border-b border-line-2 last:border-0">
          {line(r)}
          {r.replies?.map((m) => line(m, true))}
          {reply?.id === r.id ? (
            <div className="flex flex-col gap-2 pl-8">
              <Area label={`Trả lời ${r.person.name}`} rows={2} maxLength={2000} value={reply.text} onChange={(e) => setReply({ id: r.id, text: e.target.value })} />
              <div className="flex items-center gap-2">
                <Btn size={40} disabled={!reply.text.trim() || ask.isPending} onClick={() => ask.mutate({ content: reply.text.trim(), parentId: r.id })}>
                  Gửi trả lời
                </Btn>
                <Btn kind="txt" size={40} onClick={() => setReply(null)}>
                  Hủy
                </Btn>
              </div>
            </div>
          ) : (
            <div className="pl-8">
              <Btn kind="txt" size={40} onClick={() => setReply({ id: r.id, text: "" })}>
                Trả lời
              </Btn>
            </div>
          )}
        </div>
      ))}
    </Card>
  );
}

function Chapters({ c, id }: { c: VideoCourse; id: string }) {
  const open = !!c.enrollment;
  return (
    <>
      {c.sections?.map((s) => {
        const here = s.lessons.some((l) => l.id === id);
        const done = s.lessons.filter((l) => isDone(c, l.id)).length;
        return (
          <details key={s.id} open={here} className="rounded-[20px] bg-surface border border-line-2 px-5 py-2">
            <summary className="flex items-center justify-between gap-2.5 min-h-13 cursor-pointer">
              <H2>{s.title}</H2>
              <span className="text-sm text-ink-2 whitespace-nowrap">
                {done}/{s.lessons.length}
              </span>
            </summary>
            {s.lessons.map((l) => {
              const cur = l.id === id;
              const ok = isDone(c, l.id);
              const can = open || l.isPreview;
              const row = (
                <>
                  <span className={cn("flex items-center justify-center size-8 flex-none rounded-full flex-none", ok ? "bg-brand text-on-brand" : cur ? "bg-surface border-4 border-gold" : "bg-surface border-3 border-mute")}>{ok ? <Check size={16} aria-label="Đã xong" /> : !can && <Lock size={13} aria-label="Chưa mở" />}</span>
                  <span className={cn("min-w-0 flex-1 text-base", cur ? "font-bold" : "font-medium")}>{l.title}</span>
                  <span className="text-sm text-ink-2">{metaOf(l)}</span>
                </>
              );
              return can ? (
                <Link key={l.id} href={learnHref(c.slug, l.id)} aria-current={cur ? "page" : undefined} className="flex items-center gap-3.5 py-3 no-underline text-ink border-b border-line-2 last:border-0">
                  {row}
                </Link>
              ) : (
                <div key={l.id} className="flex items-center gap-3.5 py-3 border-b border-line-2 last:border-0">
                  {row}
                </div>
              );
            })}
          </details>
        );
      })}
    </>
  );
}

function Quiz({ c, l, qs, onDone }: { c: VideoCourse; l: VideoLesson; qs: QuizQ[]; onDone: (ok: number) => void }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [ok, setOk] = useState(0);
  const [end, setEnd] = useState(false);
  const q = qs[i];
  const good = pick != null && !!q.options[pick].isCorrect;
  if (end)
    return (
      <Room title="Kiểm tra nhanh" desc={l.title} back={learnHref(c.slug, l.id)}>
        <Stage className="items-center justify-center text-center">
          <H1>
            Đúng {ok} trên {qs.length} câu
          </H1>
          <P className="text-[17px]">{ok === qs.length ? "Bạn nắm chắc phần này rồi." : "Xem lại phần giải thích của câu sai hoặc nghe lại bài một lượt nhé."}</P>
          <div className="flex items-center flex-wrap justify-center gap-2.5">
            <Btn onClick={() => onDone(ok)}>Hoàn thành, sang bài sau</Btn>
            <Btn
              kind="sec"
              onClick={() => {
                setI(0);
                setPick(null);
                setOk(0);
                setEnd(false);
              }}
            >
              Làm lại
            </Btn>
          </div>
        </Stage>
      </Room>
    );
  return (
    <Room
      title="Kiểm tra nhanh"
      desc={`Câu ${i + 1} trên ${qs.length}`}
      back={learnHref(c.slug, l.id)}
      foot={
        <>
          <span className="min-w-0 flex-1" />
          <Btn
            disabled={pick == null}
            onClick={() => {
              if (i + 1 >= qs.length) return setEnd(true);
              setI(i + 1);
              setPick(null);
            }}
          >
            {i + 1 >= qs.length ? "Xem kết quả" : "Câu tiếp"}
          </Btn>
        </>
      }
    >
      <Stage width={720}>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.4] whitespace-pre-line">
          <Mixed>{q.prompt}</Mixed>
        </h1>
        <div className="flex flex-col gap-2.5">
          {q.options.map((o, k) => {
            const st = pick == null ? "" : o.isCorrect ? "ok" : pick === k ? "bad" : "";
            return (
              <button
                key={k}
                type="button"
                disabled={pick != null}
                onClick={() => {
                  setPick(k);
                  if (o.isCorrect) setOk(ok + 1);
                }}
                className={cn(
                  "flex items-center justify-between gap-3 min-h-14.5 px-4.5 py-3 rounded-[16px] text-[17px] font-medium text-left border-2",
                  st === "ok" ? "bg-ok-soft text-ok border-ok" : st === "bad" ? "bg-bad-soft text-bad border-bad" : "bg-surface border-line",
                  pick == null && "cursor-pointer hover:border-brand",
                )}
              >
                <Mixed>{o.content}</Mixed>
                {st && (st === "ok" ? <Check aria-label="Đáp án đúng" /> : <X aria-label="Bạn chọn sai" />)}
              </button>
            );
          })}
        </div>
        {pick != null && (
          <div role="status" className={cn("flex flex-col gap-1.5 p-5 rounded-[18px]", good ? "bg-ok-soft" : "bg-bad-soft")}>
            <b className="text-[17px]">{good ? "Đúng rồi" : "Chưa đúng"}</b>
            {q.explanation && <p className="text-base leading-[1.55]">{q.explanation}</p>}
          </div>
        )}
      </Stage>
    </Room>
  );
}

function Body({ c, l }: { c: VideoCourse; l: VideoLesson }) {
  const router = useRouter();
  const sp = useSearchParams();
  const save = useSaveProgress(c.slug);
  const player = useRef<PlayerRef>(null);
  const all = lessonsOf(c);
  const i = all.findIndex((x) => x.id === l.id);
  const [prev, next] = [all[i - 1], all[i + 1]];
  const qs = quizOf(l);
  const video = blocksOf(l, "VIDEO")[0]?.contentJson;
  const yt = video ? str(video.youtubeId) || extractYoutubeId(str(video.url) || str(video.videoUrl)) : null;
  const file = str(video?.videoUrl) || str(video?.url);
  const sound = !video ? str(blocksOf(l, "AUDIO")[0]?.contentJson?.url) : "";
  const docs = blocksOf(l, "DOCUMENT", "FILE", "PDF");
  const main = blocksOf(l, "VIDEO")[0] ?? (sound ? blocksOf(l, "AUDIO")[0] : undefined);
  const texts = (l.blocks ?? []).filter((b) => b !== main && !["QUIZ", "DOCUMENT", "FILE", "PDF", "VIDEO"].includes(b.blockType.toUpperCase()));
  const asks = useQuery({ queryKey: ["lesson-asks", l.id], queryFn: () => courseApi.questions(l.id), retry: false, enabled: !!c.enrollment });
  const [tab, setTab] = useState("SUM");
  const [start] = useState(() => progressOf(c, l.id)?.lastPositionJson?.seconds ?? 0);
  const last = useRef({ at: 0, done: isDone(c, l.id), t: start });
  const mine = !!c.enrollment || l.isPreview;
  const put = save.mutate;
  const tick = useCallback(
    (t: number, d: number) => {
      if (!mine || !d) return;
      const s = last.current;
      const pc = (t / d) * 100;
      s.t = t;
      // Xem từ 90% thì tính là xong. Có bài kiểm tra thì phải làm xong mới tính.
      if (!s.done && pc >= 90 && !qs.length) {
        s.done = true;
        return put({ id: l.id, done: true, percent: 100, position: { seconds: 0 } });
      }
      if (Date.now() - s.at > 15000 && t > 3) {
        s.at = Date.now();
        put({ id: l.id, done: s.done, percent: Math.min(99, pc), position: { seconds: Math.floor(t) } });
      }
    },
    [mine, qs.length, l.id, put],
  );
  const finish = (ok?: number) => {
    if (mine) put({ id: l.id, done: true, percent: 100, position: { seconds: 0, ...(ok != null ? { quiz: { ok, total: qs.length } } : {}) } });
    const left = all.filter((x) => x.id !== l.id && !isDone(c, x.id)).length;
    if (!c.enrollment) router.push(`/courses/${c.slug}`);
    else if (!left) router.push(`/courses/${c.slug}/done`);
    else router.push(next ? learnHref(c.slug, next.id) : `/courses/${c.slug}`);
  };
  if (qs.length && (sp.get("quiz") || (!main && !texts.length))) return <Quiz c={c} l={l} qs={qs} onDone={finish} />;
  const go = qs.length ? { href: `${learnHref(c.slug, l.id)}?quiz=1`, label: "Làm bài kiểm tra" } : null;
  return (
    <Room title={l.title} desc={`${c.title}, bài ${i + 1} trên ${all.length}`} back={`/courses/${c.slug}`}>
      <div className="grid items-start gap-6 p-4 sm:p-6 w-full max-w-7xl mx-auto lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <div className="flex flex-col gap-5 min-w-0">
          {yt ? <YoutubePlayer ref={player} id={yt} start={start} onTick={tick} /> : file ? <FilePlayer ref={player} url={file} captions={str(video?.captionsUrl) || undefined} start={start} onTick={tick} /> : sound ? <FilePlayer ref={player} url={sound} audio start={start} onTick={tick} /> : null}
          <Tabs
            label="Phần của bài học"
            value={tab}
            onChange={setTab}
            items={[
              { value: "SUM", label: main ? "Tóm tắt" : "Bài đọc" },
              { value: "DOC", label: "Tài liệu" },
              { value: "NOTE", label: "Ghi chú" },
              ...(asks.isSuccess ? [{ value: "ASK", label: "Hỏi đáp" }] : []),
            ]}
          />
          {tab === "SUM" &&
            (texts.length ? (
              <Card className="flex flex-col gap-4.5">
                {texts.map((b) => (
                  <Block key={b.id} b={b} slot="text" />
                ))}
              </Card>
            ) : (
              <P>{main ? "Bài này chưa có phần tóm tắt." : "Bài này chưa có nội dung."}</P>
            ))}
          {tab === "DOC" &&
            (docs.length ? (
              <Card className="py-2">
                {docs.map((b) => (
                  <ListRow
                    key={b.id}
                    icon={FileText}
                    title={str(b.contentJson?.title) || "Tài liệu của bài"}
                    right={
                      <Btn kind="sec" size={44} icon={Download} href={str(b.contentJson?.url)} external>
                        Mở
                      </Btn>
                    }
                  />
                ))}
              </Card>
            ) : (
              <P>Bài này không có tài liệu kèm theo.</P>
            ))}
          {tab === "NOTE" && <Notes key={l.id} lessonId={l.id} player={player} />}
          {tab === "ASK" && asks.data && <Asks lessonId={l.id} rows={asks.data} />}
          <div className="flex items-center flex-wrap justify-between gap-2.5">
            {prev && (c.enrollment || prev.isPreview) ? (
              <Btn kind="sec" icon={ArrowLeft} href={learnHref(c.slug, prev.id)}>
                Bài trước
              </Btn>
            ) : (
              <span />
            )}
            {go ? <Btn href={go.href}>{go.label}</Btn> : <Btn onClick={() => finish()}>{!c.enrollment ? "Xong bài học thử" : next ? "Hoàn thành, sang bài sau" : "Hoàn thành"}</Btn>}
          </div>
        </div>
        <aside className="flex flex-col gap-3 min-w-0">
          <Chapters c={c} id={l.id} />
        </aside>
      </div>
    </Room>
  );
}

export function LessonRoom({ slug, id }: { slug: string; id: string }) {
  const cq = useCourse(slug);
  const lq = useQuery({ queryKey: ["video-lesson", id], queryFn: () => courseApi.lesson(id), retry: (n, e) => !isNotReady(e) && n < 2 });
  if (cq.isError || lq.isError) {
    const locked = lq.isError && isNotReady(lq.error);
    return (
      <Room title={cq.data?.title ?? "Bài học"} back={`/courses/${slug}`}>
        <Stage className="justify-center">
          <GuestGate title="Đăng nhập để xem bài học">{locked ? <Empty icon={Lock} title="Bài này chưa mở" action={<Btn href={`/courses/${slug}`}>Về trang khóa học</Btn>}>Vào học khóa này để mở mọi bài.</Empty> : <ErrorState error={cq.error ?? lq.error} onRetry={() => (void cq.refetch(), void lq.refetch())} title="Chưa mở được bài học" />}</GuestGate>
        </Stage>
      </Room>
    );
  }
  if (cq.isPending || lq.isPending)
    return (
      <Room title="Đang mở bài học" back={`/courses/${slug}`}>
        <div className="grid gap-6 p-4 sm:p-6 w-full max-w-7xl mx-auto lg:grid-cols-[2fr_1fr]">
          <Skeleton className="aspect-video rounded-[20px]" />
          <Skeleton className="h-80 rounded-[20px]" />
        </div>
      </Room>
    );
  return <Body key={id} c={cq.data} l={lq.data} />;
}
