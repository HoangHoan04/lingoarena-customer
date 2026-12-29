"use client";

import { Buddy, loadCast, type Mood } from "@/components/cast/Buddy";
import { CastCtx, hostOf, partnerOf } from "@/components/cast/host";
import { Train } from "@/components/cast/Scenery";
import { Btn, IconBtn, Mixed, RouteLine, Bar } from "@/components/kit";
import { useOnline } from "@/hooks/useOnline";
import { useSettings } from "@/hooks/useLearn";
import { diffWords, grade, type Verdict } from "@/lib/exercise/grade";
import { LISTENING, readMute, SPEAKING } from "@/lib/exercise/mute";
import { countLesson } from "@/components/shell/InstallInvite";
import { dropFinish, queueFinish } from "@/lib/exercise/outbox";
import { hasHan, type CourseTone } from "@/lib/lang";
import { setAccent, stopSpeaking } from "@/lib/speech";
import { playErrorSound, playSuccessSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { uuid } from "@/lib/uuid";
import { sessionApi } from "@/services/v2";
import type { Answer, AnswerEvent, Exercise, Session, SessionResult } from "@/types/v2";
import { CircleCheck, CircleX, Flag, Lightbulb, MessageCircleQuestion, WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExerciseView, SELF_RUN } from "./ExerciseView";
import type { ExCtx } from "./parts";
import { MuteSheet, QuitSheet, ReportSheet, TipsSheet, WhySheet } from "./sheets";

export type LocalSummary = {
  correct: number;
  total: number;
  durationMs: number;
};


function givenText(a: Answer | null) {
  if (!a) return undefined;
  if ("text" in a) return a.text;
  if ("tiles" in a) return a.tiles.join(" ");
  return undefined;
}

/** Trình chạy bài: một câu mỗi lần, chấm ngay, làm lại câu sai ở cuối. */
export function Player({
  session,
  tone,
  tipsUnitId,
  onDone,
  onQuit,
}: {
  session: Session;
  tone: CourseTone;
  tipsUnitId?: string;
  onDone: (r: { result: SessionResult | null; local: LocalSummary; pending?: Promise<SessionResult> }) => void;
  onQuit: () => void;
}) {
  const { settings } = useSettings();
  const online = useOnline();
  const isTest = session.type === "UNIT_TEST" || session.type === "JUMP";
  const [muteTick, setMuteTick] = useState(0);

  const all = useMemo(() => {
    void muteTick;
    const m = readMute();
    return session.exercises.filter(
      (e) => !(m.listening && LISTENING.includes(e.type)) && !(m.speaking && SPEAKING.includes(e.type)),
    );
  }, [session.exercises, muteTick]);

  const [done, setDone] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(session.answeredIds.map((id) => [id, true])),
  );
  const [skip, setSkip] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [fixing, setFixing] = useState<string[] | null>(null);
  const [intro, setIntro] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [checking, setChecking] = useState(false);
  const [sheet, setSheet] = useState<null | "quit" | "tips" | "why" | "report" | "mute">(null);
  const [turn, setTurn] = useState(0);
  const [finishing, setFinishing] = useState(false);
  /** Số câu đúng liền nhau; số âm là số câu sai liền nhau. */
  const [run, setRun] = useState(0);

  const queue = fixing
    ? fixing.map((id) => session.exercises.find((e) => e.id === id)!).filter(Boolean)
    : all.filter((e) => !(e.id in done) || e.id === skip[0]);
  const [holdId, setHoldId] = useState<string | null>(null);
  const ex: Exercise | undefined = (holdId && session.exercises.find((e) => e.id === holdId)) || queue[0];

  const pending = useRef<AnswerEvent[]>([]);
  const sending = useRef(false);
  const startedAt = useRef(0);
  const shownAt = useRef(0);
  const hint = useRef(false);
  const attempts = useRef<Record<string, number>>({});
  const firstRight = useRef(0);
  const firstTotal = useRef(0);

  useEffect(() => {
    startedAt.current = Date.now();
    void loadCast();
    return stopSpeaking;
  }, []);
  useEffect(() => setAccent(settings.learning.accent), [settings.learning.accent]);
  useEffect(() => {
    shownAt.current = Date.now();
    hint.current = false;
  }, [ex?.id, turn]);

  const flush = useCallback(async () => {
    if (sending.current || !pending.current.length || !navigator.onLine) return;
    sending.current = true;
    const batch = [...pending.current];
    try {
      await sessionApi.events(session.id, batch);
      const ids = new Set(batch.map((b) => b.clientId));
      pending.current = pending.current.filter((e) => !ids.has(e.clientId));
    } catch {
      /* giữ lại, gửi kèm lúc kết thúc */
    } finally {
      sending.current = false;
    }
  }, [session.id]);
  useEffect(() => {
    if (online) void flush();
  }, [online, flush]);

  const settle = useCallback(
    (a: Answer, v: Verdict) => {
      if (!ex) return;
      setHoldId(ex.id);
      setAnswer(a);
      setVerdict(v);
      if (!v.unavailable && !v.skipped) setRun((k) => (v.correct ? Math.max(0, k) + 1 : Math.min(0, k) - 1));
      const n = (attempts.current[ex.id] = (attempts.current[ex.id] ?? 0) + 1);
      pending.current.push({
        clientId: uuid(),
        exerciseId: ex.id,
        answer: a,
        correct: v.correct,
        durationMs: Math.min(600_000, Date.now() - shownAt.current),
        hintUsed: hint.current || undefined,
        attempt: n,
        at: new Date().toISOString(),
      });
      void flush();
      if (n === 1 && !v.unavailable) {
        firstTotal.current++;
        if (v.correct) firstRight.current++;
      }
      if (settings.learning.soundEffects) (v.correct ? playSuccessSound : playErrorSound)();
      if (settings.learning.haptics && !v.correct) navigator.vibrate?.(60);
    },
    [ex, flush, settings.learning.haptics, settings.learning.soundEffects],
  );

  const gradeApi = useCallback<NonNullable<ExCtx["grade"]>>(
    (body) => sessionApi.grade(ex!.id, { sessionId: session.id, ...body }),
    [ex, session.id],
  );

  const check = async () => {
    if (!ex || !answer || verdict || checking) return;
    const v = grade(ex, answer);
    const needAi =
      online && (ex.type === "E20" || (ex.type === "E05" && !v.correct && ex.payload.aiFallback && "text" in answer));
    if (!needAi || !("text" in answer)) return settle(answer, v);
    setChecking(true);
    try {
      const wait = ex.type === "E20" ? 45_000 : 3_000;
      const g = await Promise.race([
        gradeApi({ text: answer.text }),
        new Promise<null>((r) => setTimeout(() => r(null), wait)),
      ]);
      if (ex.type === "E20") {
        if (g?.available) {
          localStorage.removeItem(`la-draft-${ex.id}`);
          settle(
            { gradeId: g.gradeId },
            {
              correct: g.correct,
              score: g.score,
              note: [g.feedback, ...(g.corrections ?? []).map((c) => `${c.wrong} → ${c.right}: ${c.note}`)].filter(Boolean).join("\n"),
            },
          );
        } else settle({ skipped: true }, { correct: true, unavailable: true, note: "Chưa chấm được bài viết lúc này. Bài của bạn vẫn lưu nháp trên máy." });
      } else if (g?.available && g.correct) settle(answer, { correct: true, note: g.feedback, alternative: v.expected });
      else settle(answer, { ...v, note: g?.feedback });
    } catch {
      if (ex.type === "E20") settle({ skipped: true }, { correct: true, unavailable: true, note: "Chưa chấm được bài viết lúc này. Bài của bạn vẫn lưu nháp trên máy." });
      else settle(answer, v);
    } finally {
      setChecking(false);
    }
  };

  const complete = async () => {
    setFinishing(true);
    const durationMs = Date.now() - startedAt.current;
    const events = [...pending.current];
    const total = Math.max(firstTotal.current, 1);
    const local: LocalSummary = { correct: firstRight.current, total, durationMs };
    queueFinish({ sessionId: session.id, durationMs, events });
    countLesson();
    if (!navigator.onLine) return onDone({ result: null, local });
    const p = sessionApi.complete(session.id, { durationMs, events }).then((r) => {
      dropFinish(session.id);
      return r;
    });
    const quick = await Promise.race([p.catch(() => null), new Promise<undefined>((r) => setTimeout(() => r(undefined), 2000))]);
    if (quick) onDone({ result: quick, local });
    else onDone({ result: null, local, pending: quick === undefined ? p : undefined });
  };

  const next = () => {
    if (!ex || !verdict) return;
    stopSpeaking();
    // Câu nói bị bỏ qua thì không bắt làm lại
    const passOver = !!verdict.skipped && SPEAKING.includes(ex.type);
    const right = verdict.correct || passOver;
    setAnswer(null);
    setVerdict(null);
    setHoldId(null);
    setSheet(null);
    setTurn((t) => t + 1);
    if (fixing) {
      const rest = fixing.slice(1);
      const q = right ? rest : [...rest, ex.id];
      if (!q.length) void complete();
      setFixing(q);
      return;
    }
    const nextDone = { ...done, [ex.id]: right };
    setDone(nextDone);
    const bad = right || isTest ? wrong : [...wrong, ex.id];
    setWrong(bad);
    if (all.some((e) => !(e.id in nextDone))) return;
    // Hết câu: còn câu sai thì làm lại, bài kiểm tra thì kết thúc luôn
    if (bad.length && !isTest) {
      setFixing(bad);
      setIntro(true);
    } else void complete();
  };

  const self = !!ex && SELF_RUN.includes(ex.type);
  const ready = !!answer && !checking;

  // Phím tắt: 1–9 chọn, Enter kiểm tra hoặc đi tiếp, Space nghe lại
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheet || (e.target as HTMLElement)?.closest?.("[role=dialog]")) return;
      const el = e.target as HTMLElement;
      const field = el?.matches?.("input,textarea,select") ? (el as HTMLInputElement) : null;
      if (e.key === "Enter" && !e.shiftKey) {
        if (el?.closest?.("a,button") && !el.closest("[data-choice]")) return;
        if (field && !field.matches("input,[data-submit]")) return;
        e.preventDefault();
        document.querySelector<HTMLButtonElement>("[data-primary]:not(:disabled),[data-next]:not(:disabled)")?.click();
      } else if (!field && /^[1-9]$/.test(e.key)) {
        document.querySelector<HTMLButtonElement>(`[data-choice="${e.key}"]:not(:disabled)`)?.click();
      } else if (e.key === " " && (!field || !field.value) && !el?.closest?.("a,button")) {
        const r = document.querySelector<HTMLButtonElement>("[data-replay]");
        if (r) {
          e.preventDefault();
          r.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.length) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // Không còn câu nào ngay từ đầu (đã làm hết hoặc đều bị ẩn)
  const empty = !ex && !finishing && !fixing;
  useEffect(() => {
    if (empty) void complete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empty]);

  const pri = tone === "plum" ? "plum" : "pri";
  const doneCount = Math.min(all.length, all.filter((e) => e.id in done).length);
  const ctx: ExCtx = {
    tone,
    settings,
    sessionId: session.id,
    onHint: () => {
      hint.current = true;
    },
    grade: gradeApi,
  };

  const host = hostOf(ex?.type, tone, isTest);
  const combo = !!verdict?.correct && !verdict.unavailable && run > 0 && run % 5 === 0;

  if (intro && fixing)
    return (
      <div className="flex flex-col mh-dvh bg-surface text-ink min-h-dvh">
        <Top total={all.length} i={all.length} tone={tone} onQuit={() => setSheet("quit")} />
        <main className="flex flex-col justify-center gap-6 px-5 min-w-0 flex-1 w-full mx-auto max-w-[640px]">
          <Buddy who={host} mood="covu" size={150} />
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold leading-[1.12]">Làm lại {fixing.length} câu vừa sai</h1>
          <p className="text-[17px] leading-[1.55] text-ink-2">Sửa xong là hoàn thành bài. Không trừ điểm thêm.</p>
        </main>
        <footer className="p-5 w-full mx-auto max-w-[640px]">
          <Btn block size={56} kind={pri} data-primary onClick={() => setIntro(false)}>
            Làm lại
          </Btn>
        </footer>
        <QuitSheet open={sheet === "quit"} onClose={() => setSheet(null)} onQuit={onQuit} done={doneCount} total={all.length} />
      </div>
    );

  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      {!online && (
        <div role="status" className="flex items-center justify-center gap-2.5 px-5 py-3 bg-gold-soft text-gold-deep text-sm font-semibold">
          <WifiOff size={18} aria-hidden />
          Mất mạng. Cứ làm tiếp, bài sẽ gửi sau.
        </div>
      )}
      <Top
        total={all.length}
        i={fixing ? all.length : doneCount}
        tone={tone}
        boost={combo}
        onQuit={() => setSheet("quit")}
        onTips={isTest ? undefined : () => setSheet("tips")}
      />
      <main className={cn("flex flex-col gap-6 px-5 pt-6 pb-6 min-w-0 flex-1 w-full mx-auto max-w-[680px] lg:px-10 lg:gap-8 lg:justify-center", verdict && "pb-24")}>
        {ex && !finishing ? (
          <CastCtx value={{ host, partner: partnerOf(tone), away: !!verdict }}>
          <ExerciseView
            key={`${ex.id}-${turn}`}
            ex={ex}
            answer={answer}
            setAnswer={(a) => !verdict && setAnswer(a)}
            finish={(a, v) => !verdict && settle(a, v ?? grade(ex, a))}
            locked={!!verdict || checking}
            verdict={verdict}
            ctx={ctx}
            onMute={() => setSheet("mute")}
          />
          </CastCtx>
        ) : (
          <p role="status" className="text-center text-ink-3 text-base my-auto">
            Đang tổng kết bài
          </p>
        )}
        {ex && !verdict && LISTENING.includes(ex.type) && (
          <button type="button" onClick={() => setSheet("mute")} className="self-center h-11 px-3.5 text-sm font-semibold text-ink-3 underline underline-offset-4">
            Không nghe được lúc này
          </button>
        )}
      </main>

      {ex && !finishing && (verdict || !self) && (
        <footer
          role={verdict ? "status" : undefined}
          className={cn(
            "sticky bottom-0 z-20",
            verdict
              ? cn("rounded-t-[24px] lg:rounded-none animate-rise", verdict.correct ? "bg-ok-soft" : "bg-bad-soft")
              : "bg-surface lg:border-t border-line",
          )}
        >
          {verdict && (
            <span className="absolute inset-x-0 bottom-full h-24 overflow-hidden pointer-events-none">
              <span className="flex items-end justify-end h-full w-full mx-auto max-w-[680px] lg:max-w-[1080px] px-6 lg:px-10">
                <Buddy key={turn} who={host} mood={moodOf(verdict, run, combo)} bust size={112} className="animate-peek" />
              </span>
            </span>
          )}
          <div className="w-full mx-auto max-w-[680px] lg:max-w-[1080px] px-5 lg:px-10 py-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            {verdict ? (
              <Feedback
                v={verdict}
                combo={combo ? run : 0}
                given={givenText(answer)}
                onNext={next}
                onWhy={!verdict.correct && !verdict.unavailable && !(verdict.skipped && SPEAKING.includes(ex.type)) ? () => setSheet("why") : undefined}
                onReport={() => setSheet("report")}
              />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <Btn kind="sec" size={56} className="hidden sm:inline-flex" onClick={() => settle({ skipped: true }, grade(ex, { skipped: true }))}>
                  Bỏ qua
                </Btn>
                <Btn
                  data-primary
                  kind={pri}
                  size={56}
                  loading={checking}
                  disabled={!ready}
                  className="flex-1 sm:flex-none sm:min-w-44"
                  onClick={() => void check()}
                >
                  {checking ? "Đang chấm" : ex.type === "E20" ? "Nộp bài" : "Kiểm tra"}
                </Btn>
              </div>
            )}
          </div>
        </footer>
      )}

      <QuitSheet open={sheet === "quit"} onClose={() => setSheet(null)} onQuit={onQuit} done={doneCount} total={all.length} />
      <TipsSheet open={sheet === "tips"} onClose={() => setSheet(null)} unitId={tipsUnitId} hint={ex?.payload.hint} />
      <MuteSheet
        open={sheet === "mute"}
        onClose={() => setSheet(null)}
        onApply={() => {
          setSheet(null);
          setSkip([]);
          setAnswer(null);
          setTurn((t) => t + 1);
          setMuteTick((t) => t + 1);
          if (fixing) {
            const m = readMute();
            const left = fixing.filter((id) => {
              const t = session.exercises.find((e) => e.id === id)?.type ?? "";
              return !(m.listening && LISTENING.includes(t)) && !(m.speaking && SPEAKING.includes(t));
            });
            setFixing(left);
            if (!left.length) void complete();
          }
        }}
      />
      {ex && (
        <>
          <WhySheet
            key={`w-${ex.id}-${turn}`}
            open={sheet === "why"}
            onClose={() => setSheet(null)}
            onNext={next}
            exerciseId={ex.id}
            sessionId={session.id}
            answer={answer}
            unitId={tipsUnitId}
          />
          <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} exerciseId={ex.id} sessionId={session.id} answer={answer} />
        </>
      )}
    </div>
  );
}

/** Nhân vật phản ứng theo kết quả: sai liền hai câu thì cổ vũ thay vì buồn. */
const moodOf = (v: Verdict, run: number, combo: boolean): Mood => (v.unavailable || v.skipped ? "nghi" : combo ? "mung" : v.correct ? "vui" : run <= -2 ? "covu" : "buon");

function Top({ total, i, tone, boost, onQuit, onTips }: { total: number; i: number; tone: CourseTone; boost?: boolean; onQuit: () => void; onTips?: () => void }) {
  const at = total > 1 && total <= 20 ? (Math.min(i, total - 1) / (total - 1)) * 100 : (Math.min(i, total) / Math.max(1, total)) * 100;
  return (
    <header className="flex items-center gap-3 lg:gap-5 px-4 pt-3.5 lg:px-10 lg:pt-5 w-full mx-auto max-w-[1080px]">
      <IconBtn icon={X} label="Thoát bài học" onClick={onQuit} />
      <div className="relative min-w-0 flex-1">
        {boost && (
          <span aria-hidden className="absolute -inset-y-2 inset-x-0 overflow-hidden rounded-full">
            <span className="block h-full w-full rounded-full animate-shine bg-linear-to-r from-transparent via-gold to-transparent" />
          </span>
        )}
        <span className="relative block">
        {total <= 20 ? <RouteLine total={total} current={i} tone={tone} dot={total > 14 ? 7 : 9} thickness={4} /> : <Bar value={(i / total) * 100} tone={tone} h={10} />}
        </span>
        <span aria-hidden className="absolute top-1/2 transition-[left] duration-500 ease-out" style={{ left: `${at}%`, transform: `translate(-${at}%, -62%)` }}>
          <Train width={34} cars={0} body={tone === "plum" ? "#8C2F5E" : undefined} className={cn(boost && "animate-dash")} />
        </span>
      </div>
      {onTips ? <IconBtn icon={Lightbulb} label="Mở mẹo" onClick={onTips} /> : <span className="w-11 flex-none" />}
    </header>
  );
}

const PRAISE = ["Đúng rồi", "Chính xác", "Tốt lắm", "Chuẩn"];

function Feedback({
  v,
  combo = 0,
  given,
  onNext,
  onWhy,
  onReport,
}: {
  v: Verdict;
  /** Số câu đúng liền khi chạm mốc 5, 10, 15. */
  combo?: number;
  given?: string;
  onNext: () => void;
  onWhy?: () => void;
  onReport: () => void;
}) {
  const ok = v.correct;
  const zh = hasHan(v.expected);
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);
  return (
    <div className="flex flex-col lg:flex lg:flex-row lg:items-center lg:items-start gap-3.5 lg:gap-4.5 lg:justify-between">
      <div className="flex items-center items-start gap-3 lg:gap-4.5 min-w-0 flex-1 min-w-0">
        <span className={cn("flex-none", ok ? "text-ok" : "text-bad")}>{ok ? <CircleCheck size={28} aria-hidden /> : <CircleX size={28} aria-hidden />}</span>
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 min-w-0">
          <span className={cn("font-heading tracking-[-0.01em] text-balance text-[22px] lg:text-2xl font-bold leading-[1.25]", ok ? "text-ok" : "text-bad")}>
            {v.unavailable ? "Bỏ qua câu này" : combo ? `${combo} câu đúng liền` : ok ? praise : v.skipped ? (v.expected ? "Đáp án là" : "Đã bỏ qua") : "Chưa đúng"}
            {v.score != null && `, ${Math.round(v.score)}/100`}
          </span>
          {!ok && v.expected && (
            <p className={cn("font-semibold leading-[1.45] break-words", zh ? "font-hanzi text-[22px]" : "text-lg")} lang={zh ? "zh-Hans" : undefined}>
              {diffWords(v.expected, given).map((w, i) => (
                <span key={i} className={w.hot ? "border-b-3 border-bad" : undefined}>
                  {w.t}
                </span>
              ))}
            </p>
          )}
          {ok && v.alternative && (
            <p className="text-[15px] leading-[1.55]">
              Cũng có thể nói: <Mixed>{v.alternative}</Mixed>
            </p>
          )}
          {v.note && (
            <p className="text-[15px] leading-[1.55] whitespace-pre-line max-h-40 overflow-y-auto">
              <Mixed>{v.note}</Mixed>
            </p>
          )}
        </div>
        <IconBtn icon={Flag} label="Báo lỗi câu này" onClick={onReport} className={cn("lg:hidden", ok ? "text-ok" : "text-bad")} />
      </div>
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-2.5 flex-none">
        <Btn kind="txt" size={56} icon={Flag} onClick={onReport} className={cn("hidden lg:inline-flex", ok ? "text-ok" : "text-bad")}>
          Báo lỗi
        </Btn>
        {onWhy && (
          <Btn kind="sec" icon={MessageCircleQuestion} onClick={onWhy} className="lg:h-14">
            Vì sao sai?
          </Btn>
        )}
        <Btn data-primary kind={ok ? "ok" : "bad"} size={56} onClick={onNext}>
          Tiếp tục
        </Btn>
      </div>
    </div>
  );
}
