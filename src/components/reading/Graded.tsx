"use client";

import { Buddy } from "@/components/cast/Buddy";
import { Bar, Btn, Card, Chip, Empty, ErrorState, H2, Hanzi, IconBtn, ListRow, Loading, Mixed, Pills, Skeleton, TONE, type Tone } from "@/components/kit";
import { QuizReview, QuizRun, type QuizRes } from "@/components/practice/QuizRun";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { storyApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { Story, StoryRow } from "@/types/v2";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ALargeSmall, BookOpenText, Cat, Check, MailOpen, Soup, Square, Store, Sun, TrainFront, Users, Volume2, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Readable, WordLookup } from "./Lookup";

const ICON: Record<string, LucideIcon> = { soup: Soup, "train-front": TrainFront, cat: Cat, users: Users, "mail-open": MailOpen, sun: Sun, store: Store };
const TONES: Tone[] = ["amber", "brand", "violet", "ok", "bad"];
const look = (s: Pick<StoryRow, "id" | "icon" | "language">): [LucideIcon, Tone] => [
  ICON[s.icon ?? ""] ?? BookOpenText,
  s.language === "zh-Hans" ? "plum" : TONES[[...s.id].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length],
];

const TAKE = 24;
const LEVELS = ["fit", "A1", "A2", "B1", "B2", "HSK 1", "HSK 2"];
export function GradedLibrary() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const [picked, setLv] = useState<string>();
  const lv = picked ?? (authed ? "fit" : "ALL");
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ["stories", lv, page],
    queryFn: () => storyApi.list(page * TAKE, TAKE, lv === "fit" ? { fit: true } : lv === "ALL" ? {} : { level: lv }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHead back="/reading" title="Truyện phân cấp" desc="Truyện ngắn viết theo trình độ, chạm từ để tra." />
      <Pills
        label="Trình độ"
        value={lv}
        onChange={(v) => {
          setLv(v);
          setPage(0);
        }}
        items={(authed ? ["fit", "ALL", ...LEVELS.slice(1)] : ["ALL", ...LEVELS.slice(1)]).map((v) => ({ value: v, label: v === "fit" ? "Vừa sức bạn" : v === "ALL" ? "Tất cả" : v }))}
      />
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty icon={BookOpenText} tone="amber" title={lv === "fit" ? "Chưa có truyện vừa sức" : "Chưa có truyện nào"} action={lv !== "ALL" && <Btn kind="sec" onClick={() => setLv("ALL")}>Xem tất cả truyện</Btn>}>
          {lv === "fit" ? "Học thêm vài đơn vị để mở truyện dùng đúng những từ bạn đã biết." : undefined}
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4.5">
            {q.data.data.map((s) => {
              const [Icon, tone] = look(s);
              return (
                <Link key={s.id} href={`/reading/graded/${s.id}`} className="flex flex-col gap-3 p-3.5 pb-4.5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
                  <span className={cn("relative flex items-center justify-center h-42.5 rounded-[16px]", TONE[tone])}>
                    {s.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.coverUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full rounded-[16px] object-contain bg-white" />
                    ) : (
                      <Icon size={72} strokeWidth={1.3} aria-hidden />
                    )}
                    {s.completed && (
                      <Chip tone="ok" icon={Check} className="absolute right-2.5 top-2.5">
                        Đã đọc
                      </Chip>
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[17px] font-bold leading-[1.4]">
                      <Mixed>{s.title}</Mixed>
                    </span>
                    {s.titleVi && s.titleVi !== s.title && <span className="text-sm text-ink-2">{s.titleVi}</span>}
                  </span>
                  <span className="flex items-center justify-between gap-2 mt-auto">
                    <span className="text-[13px] text-ink-2">{s.knownPercent != null ? `${Math.round(s.knownPercent)}% từ đã biết` : `${s.minutes} phút`}</span>
                    <Chip tone="mute">{s.level}</Chip>
                  </span>
                </Link>
              );
            })}
          </div>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="truyện" />
        </>
      )}
    </>
  );
}

const LICENSE_URL: Record<string, string> = { "CC BY": "https://creativecommons.org/licenses/by/4.0/deed.vi" };
function Credit({ story: s }: { story: Story }) {
  if (!s.credit) return null;
  return (
    <p className="text-[13px] leading-[1.6] text-ink-2">
      {s.credit}{" "}
      {s.sourceUrl && (
        <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="underline">
          Bản gốc
        </a>
      )}
      {s.license && LICENSE_URL[s.license] && (
        <>
          {" · "}
          <a href={LICENSE_URL[s.license]} target="_blank" rel="license noreferrer" className="underline">
            Giấy phép {s.license}
          </a>
        </>
      )}
    </p>
  );
}

const SIZES = ["text-lg", "text-xl", "text-2xl"];
export function GradedStory({ id }: { id: string }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["story", id], queryFn: () => storyApi.get(id), refetchOnWindowFocus: false });
  const [page, setPage] = useState(0);
  const [stage, setStage] = useState<"read" | "quiz" | "end">("read");
  const [now, setNow] = useState(-1);
  const [size, setSize] = useState(1);
  const [word, setWord] = useState<string | null>(null);
  const [res, setRes] = useState<QuizRes[]>([]);
  const [done, setDone] = useState<Awaited<ReturnType<typeof storyApi.complete>> | null>(null);
  const [vi, setVi] = useState(-1);
  const run = useRef(0);
  const at = useRef(0);
  useEffect(() => {
    at.current = Date.now();
    return stopSpeaking;
  }, []);
  if (q.isPending) return <Loading className="min-h-dvh bg-surface" />;
  if (q.isError)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được truyện" />
      </div>
    );
  const s = q.data;
  const [Icon, tone] = look(s);
  const zh = s.language === "zh-Hans";
  const sentences = s.pages[page]?.sentences ?? [];
  const image = s.pages[page]?.imageUrl;

  const stop = () => {
    run.current++;
    stopSpeaking();
    setNow(-1);
  };
  const readAll = () => {
    if (now >= 0) return stop();
    const me = ++run.current;
    const step = (k: number) => {
      if (me !== run.current) return;
      if (k >= sentences.length) return setNow(-1);
      setNow(k);
      speak(sentences[k].ttsText || sentences[k].text, s.language, { url: sentences[k].audioUrl, rate: 0.92, onEnd: () => step(k + 1) });
    };
    step(0);
  };
  const turn = (d: number) => {
    stop();
    setVi(-1);
    setPage(page + d);
    window.scrollTo({ top: 0 });
  };
  const finish = async (r: QuizRes[]) => {
    setRes(r);
    setStage("end");
    if (!authed) return;
    try {
      setDone(await storyApi.complete(id, { answers: r.map((x) => x.pick), durationMs: Date.now() - at.current }));
      void qc.invalidateQueries({ queryKey: ["stories"] });
      void qc.invalidateQueries({ queryKey: ["review"] });
      void qc.invalidateQueries({ queryKey: ["learn"] });
    } catch {
      /* kết quả vẫn hiện, XP chưa cộng được */
    }
  };

  if (stage === "quiz")
    return (
      <QuizRun
        questions={s.questions.map((x, i) => ({
          id: String(i),
          title: x.kind === "WORD" ? "Từ mới trong truyện" : "Bạn hiểu truyện chứ?",
          question: x.question,
          options: x.options.map((o) => ({ key: o.key, text: o.text ?? "" })),
          correct: x.correctKey,
          explain: x.explanation,
        }))}
        exit="/reading/graded"
        tone="gold"
        onDone={(r) => void finish(r)}
      />
    );

  if (stage === "end")
    return (
      <main className="flex flex-col gap-6 min-h-dvh bg-ground text-ink p-4 sm:p-8">
        <div className="flex flex-col gap-6 w-full mx-auto max-w-[900px]">
          <PageHead
            back="/reading/graded"
            title={res.length ? `${res.filter((r) => r.ok).length} trên ${res.length} câu đúng` : "Đọc xong rồi"}
            desc={<Mixed>{s.title}</Mixed>}
            actions={
              <>
                <Buddy who="sau" bust mood="vui" size={104} className="-my-2" />
                <Btn href="/reading/graded">Truyện khác</Btn>
              </>
            }
          />
          {done && (
            <div className="flex items-center flex-wrap gap-2.5">
              <Chip tone="gold">+{done.xp} XP</Chip>
              {done.addedItems > 0 && <Chip tone="violet">{done.addedItems} từ vào lịch ôn</Chip>}
            </div>
          )}
          {s.newWords.length > 0 && (
            <Card className="flex flex-col gap-1">
              <H2>Từ mới trong truyện</H2>
              {s.newWords.map((w) => (
                <ListRow key={w.id} title={hasHan(w.text) ? <Hanzi text={w.text} pinyin={w.reading} size={26} /> : w.text} desc={w.meaningVi} right={<IconBtn icon={Volume2} label={`Nghe ${w.text}`} onClick={() => speak(w.text, s.language, { url: w.audioUrl })} />} />
              ))}
            </Card>
          )}
          {res.length > 0 && <QuizReview results={res} title="Câu hỏi" />}
          <Credit story={s} />
        </div>
      </main>
    );

  const last = page + 1 >= s.pages.length;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="sticky top-0 z-20 bg-surface border-b border-line-2">
        <div className="flex items-center gap-2 px-4 py-3 w-full mx-auto max-w-[760px]">
          <IconBtn icon={X} label="Thoát" href="/reading/graded" />
          <div className="min-w-0 flex-1">
            <Bar value={((page + 1) / s.pages.length) * 100} tone={zh ? "plum" : "gold"} h={8} label={`Trang ${page + 1} trên ${s.pages.length}`} />
          </div>
          <IconBtn icon={now >= 0 ? Square : Volume2} label={now >= 0 ? "Dừng đọc" : "Nghe cả trang"} onClick={readAll} />
          <IconBtn icon={ALargeSmall} label="Đổi cỡ chữ" onClick={() => setSize((size + 1) % 3)} />
        </div>
      </header>
      <main className="flex flex-col gap-4.5 p-5 sm:p-6 min-w-0 flex-1 w-full mx-auto max-w-[760px]">
        {page === 0 && (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-heading tracking-[-0.01em] text-balance text-[26px] sm:text-3xl font-extrabold">
                <Mixed>{s.title}</Mixed>
              </h1>
              {s.titleVi && s.titleVi !== s.title && <p className="text-ink-2 text-base">{s.titleVi}</p>}
            </div>
            {!image && (
              <div className={cn("flex items-center justify-center h-42.5 rounded-[20px]", TONE[tone])}>
                <Icon size={84} strokeWidth={1.2} aria-hidden />
              </div>
            )}
          </>
        )}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={image} src={image} alt="" className="self-center w-full h-[38vh] max-h-96 min-h-48 rounded-[20px] object-contain bg-white" />
        )}
        {sentences.map((x, i) => (
          <div key={i} className="flex flex-col gap-1">
            <p className={cn("leading-[1.8] rounded-[8px] px-1", SIZES[size], now === i && "bg-gold-soft")}>
              <Readable text={x.text} onWord={setWord} active={word} />{" "}
              <button type="button" onClick={() => setVi(vi === i ? -1 : i)} aria-expanded={vi === i} className="align-middle px-2 h-7 rounded-[8px] bg-line-2 text-ink-2 text-xs font-semibold">
                Dịch
              </button>
            </p>
            {vi === i && (
              <p className="text-[15px] leading-[1.55] text-ink-2 px-1">
                {x.reading && <span className="block text-ink-3">{x.reading}</span>}
                {x.translation}
              </p>
            )}
          </div>
        ))}
        {page === 0 && <Credit story={s} />}
      </main>
      <footer className="sticky bottom-0 bg-surface border-t border-line-2">
        <div className="flex items-center gap-2.5 p-4 pb-6 w-full mx-auto max-w-[760px]">
          <Btn kind="sec" size={56} disabled={page === 0} onClick={() => turn(-1)}>
            Trước
          </Btn>
          <Btn size={56} kind={zh ? "plum" : "pri"} className="flex-1" onClick={() => { if (!last) return turn(1); stop(); if (s.questions.length) setStage("quiz"); else void finish([]); }}>
            {last ? (s.questions.length ? "Trả lời câu hỏi" : "Đọc xong") : "Trang sau"}
          </Btn>
        </div>
      </footer>
      <WordLookup word={word} onClose={() => setWord(null)} known={s.newWords.map((w) => ({ id: w.id, text: w.text, reading: w.reading, meaningVi: w.meaningVi }))} />
    </div>
  );
}
