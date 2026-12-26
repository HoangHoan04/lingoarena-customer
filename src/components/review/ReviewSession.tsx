"use client";

import { uuid } from "@/lib/uuid";
import { Bar, Btn, Chip, ErrorState, Field, Hanzi, IconBtn, Loading, Mixed, RouteLine } from "@/components/kit";
import { StrokeCanvas } from "@/components/hanzi/StrokeCanvas";
import { useSettings } from "@/hooks/useLearn";
import { clock } from "@/hooks/useCountdown";
import { useRouter } from "@/i18n/routing";
import { matchText } from "@/lib/exercise/grade";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { reviewApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Rating, ReviewCard, ReviewFinish } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleCheck, CircleX, Volume2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

const RATE: { r: Rating; label: string; cls: string }[] = [
  { r: "AGAIN", label: "Quên", cls: "bg-bad-soft text-bad" },
  { r: "HARD", label: "Khó", cls: "bg-amber-soft text-amber" },
  { r: "GOOD", label: "Tốt", cls: "bg-ok-soft text-ok" },
  { r: "EASY", label: "Dễ", cls: "bg-brand-soft text-brand" },
];

const Face = ({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) =>
  onClick ? (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onClick()}
      className="flex flex-col items-center justify-center text-center gap-4.5 min-w-0 flex-1 p-6 rounded-[28px] bg-surface border-2 border-line-2 cursor-pointer min-h-85"
    >
      {children}
    </div>
  ) : (
    <section className="flex flex-col items-center justify-center text-center gap-4.5 min-w-0 flex-1 p-6 rounded-[28px] bg-surface border-2 border-line-2 min-h-85">{children}</section>
  );

const hear = (c: ReviewCard) => speak(c.item.text, hasHan(c.item.text) ? "zh-Hans" : "en", { url: c.item.audioUrl });

/** Tô đậm từ đang ôn trong câu ví dụ. */
function Example({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <Mixed>{text}</Mixed>;
  return (
    <span lang={hasHan(text) ? "zh-Hans" : "en"} className={hasHan(text) ? "font-hanzi" : undefined}>
      {text.slice(0, i)}
      <b className="text-ink">{text.slice(i, i + word.length)}</b>
      {text.slice(i + word.length)}
    </span>
  );
}

/** Phiên ôn thẻ. `quick` là 5 câu trắc nghiệm cho lúc chỉ có một phút. */
export function ReviewSession({ quick }: { quick?: boolean }) {
  const router = useRouter();
  const qc = useQueryClient();
  const sp = useSearchParams();
  const ahead = sp.get("ahead") === "1";
  const authed = useAuthStore((s) => s.isAuthenticated);
  const toast = useToastStore((s) => s.addToast);
  const { settings } = useSettings();
  const q = useQuery({
    queryKey: ["review-due", quick, ahead],
    queryFn: () => reviewApi.due({ limit: quick ? 5 : 20, ahead: ahead || undefined }),
    enabled: authed,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const [extra, setExtra] = useState<ReviewCard[]>([]);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [tally, setTally] = useState({ good: 0, hard: 0, again: 0 });
  const [end, setEnd] = useState<{ ms: number; r: ReviewFinish | null } | null>(null);
  const started = useRef(0);
  const shown = useRef(0);
  const touch = useRef<number | null>(null);

  const cards = [...(q.data ?? []), ...extra];
  const card = cards[i];
  const total = cards.length;
  const zh = hasHan(card?.item.text);

  useEffect(() => {
    if (!started.current && q.data) started.current = Date.now();
    shown.current = Date.now();
    if (card && !quick && card.mode === "flip" && settings.learning.autoPlayAudio && !zh) hear(card);
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, q.data]);

  const finish = async (t: typeof tally) => {
    const ms = Date.now() - started.current;
    setEnd({ ms, r: null });
    try {
      const r = await reviewApi.finish({ reviewed: t.good + t.hard + t.again, correct: t.good + t.hard, durationMs: ms });
      setEnd({ ms, r });
    } catch {
      /* vẫn hiện thống kê phiên, XP sẽ có khi tải lại */
    }
    void qc.invalidateQueries({ queryKey: ["review"] });
    void qc.invalidateQueries({ queryKey: ["learn"] });
  };

  const rate = (r: Rating) => {
    if (!card) return;
    const t = {
      good: tally.good + (r === "GOOD" || r === "EASY" ? 1 : 0),
      hard: tally.hard + (r === "HARD" ? 1 : 0),
      again: tally.again + (r === "AGAIN" ? 1 : 0),
    };
    setTally(t);
    const again = r === "AGAIN" && extra.length < 20;
    if (again) setExtra((e) => [...e, card]);
    const body = { cardId: card.cardId, rating: r, durationMs: Date.now() - shown.current, clientId: uuid() };
    // Mạng chập chờn thì gửi lại một lần, cùng mã nên máy chủ không ghi trùng
    reviewApi
      .answer(body)
      .catch(() => new Promise((ok) => setTimeout(ok, 2000)).then(() => reviewApi.answer(body)))
      .catch(() => toast("Câu vừa rồi chưa ghi được. Thẻ sẽ quay lại ở lần ôn sau.", "error"));
    setFlip(false);
    setTyped("");
    setVerdict(null);
    setPick(null);
    if (i + 1 < total + (again ? 1 : 0)) setI(i + 1);
    else void finish(t);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,button,a") || !card || quick || end) return;
      if (!flip && card.mode === "flip" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setFlip(true);
      } else if (flip && /^[1-4]$/.test(e.key)) rate(RATE[Number(e.key) - 1].r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (q.isPending) return <Loading className="min-h-dvh bg-surface" />;
  if (q.isError)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </div>
    );
  if (!cards.length || end) {
    const n = tally.good + tally.hard + tally.again;
    return (
      <div className="flex flex-col min-h-dvh bg-surface text-ink">
        <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
          <div className="w-full px-5">
            <RouteLine total={5} current={5} tone="violet" dot={20} thickness={7} />
          </div>
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold leading-[1.12]">{n ? (quick ? "Xong 5 thẻ nhanh" : "Hết thẻ hôm nay") : "Chưa có gì cần ôn"}</h1>
          <p className="text-[17px] leading-[1.55] text-ink-2">
            {end
              ? `${n} lượt trong ${clock(end.ms / 1000)}.${end.r ? ` Ngày mai có ${end.r.dueTomorrow} thẻ.` : ""}`
              : "Học bài mới để có thêm thẻ."}
          </p>
          {n > 0 && (
            <div className="grid grid-cols-3 gap-2.5 w-full">
              {(
                [
                  [tally.good, "Nhớ", "bg-ok-soft text-ok"],
                  [tally.hard, "Khó", "bg-amber-soft text-amber"],
                  [tally.again, "Quên", "bg-bad-soft text-bad"],
                ] as const
              ).map(([a, b, c]) => (
                <div key={b} className={cn("flex flex-col items-center gap-1 py-4 rounded-[16px]", c)}>
                  <span className="font-heading tracking-[-0.01em] text-balance text-[28px] font-extrabold">{a}</span>
                  <span className="text-sm font-semibold">{b}</span>
                </div>
              ))}
            </div>
          )}
          {!!end?.r?.xp && <Chip tone="gold">+{end.r.xp} XP</Chip>}
        </main>
        <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[480px]">
          <Btn block size={56} href="/learn">
            Học bài tiếp theo
          </Btn>
          <Btn block kind="txt" onClick={() => router.push("/review")}>
            Về Ôn tập
          </Btn>
        </footer>
      </div>
    );
  }

  const it = card.item;
  const ex = it.examples?.[0];
  const isType = !quick && card.mode === "type";
  // Câu nhanh: ba nghĩa nhiễu lấy từ các thẻ khác trong phiên
  const quickOpts = quick
    ? [...new Set([it.meaningVi, ...cards.filter((c) => c.item.id !== it.id).map((c) => c.item.meaningVi)])]
        .slice(0, 4)
        .sort((a, b) => a.localeCompare(b, "vi"))
    : [];

  const checkType = () => {
    const ok = matchText(typed, [card.cloze?.answer ?? it.text, it.text, ...(it.reading ? [it.reading] : [])], { typo: false }).ok;
    setVerdict(ok);
    setFlip(true);
    hear(card);
  };

  const listening = card.cardType === "LISTENING";
  return (
    <div className="flex flex-col min-h-dvh bg-ground text-ink">
      <header className="flex items-center gap-3 px-4 pt-4 w-full mx-auto max-w-[640px]">
        <IconBtn icon={X} label="Thoát ôn tập" href="/review" />
        <div className="min-w-0 flex-1">
          <Bar value={(i / total) * 100} tone="violet" h={10} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-ink-2">
          {i + 1}/{total}
        </span>
      </header>
      <main className="flex flex-col min-w-0 flex-1 p-5 gap-4 w-full mx-auto max-w-[640px] sm:justify-center">
        {quick ? (
          <>
            <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">
              Nghĩa của “<Mixed>{it.text}</Mixed>”?
            </h1>
            <div className="flex flex-col gap-3">
              {quickOpts.map((o) => {
                const show = verdict != null;
                const right = o === it.meaningVi;
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={pick === o}
                    disabled={show}
                    onClick={() => setPick(o)}
                    className={cn(
                      "flex items-center justify-between min-h-15 px-5 py-2.5 rounded-[16px] text-[17px] font-semibold text-ink text-left",
                      show && right ? "bg-ok-soft border-2 border-ok" : show && pick === o ? "bg-bad-soft border-2 border-bad" : pick === o ? "bg-brand-soft border-2 border-brand" : "bg-surface border-2 border-line",
                    )}
                  >
                    {o}
                    {(show ? right : pick === o) && <Check size={20} aria-hidden />}
                  </button>
                );
              })}
            </div>
            <div className="min-w-0 flex-1 sm:hidden" />
            <Btn
              block
              size={56}
              kind={verdict == null ? "pri" : verdict ? "ok" : "bad"}
              disabled={!pick}
              onClick={() => (verdict == null ? setVerdict(pick === it.meaningVi) : rate(verdict ? "GOOD" : "AGAIN"))}
            >
              {verdict == null ? "Kiểm tra" : "Tiếp tục"}
            </Btn>
          </>
        ) : isType && !flip ? (
          <form
            className="flex flex-col gap-4 min-w-0 flex-1 sm:flex-none"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) checkType();
            }}
          >
            <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">{zh ? "Gõ từ tiếng Trung" : "Gõ từ tiếng Anh"}</h1>
            <Face>
              <span className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold">{it.meaningVi}</span>
              {card.cloze && (
                <p className="text-[17px] leading-[1.6] text-ink-2">
                  <Mixed>{card.cloze.text}</Mixed>
                </p>
              )}
            </Face>
            <Field label="Câu trả lời" autoFocus autoCapitalize="off" autoComplete="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} className="h-13.5" />
            <Btn type="submit" block size={56} disabled={!typed.trim()}>
              Kiểm tra
            </Btn>
            <Btn kind="txt" block onClick={() => { setVerdict(false); setFlip(true); }}>
              Không nhớ
            </Btn>
          </form>
        ) : !flip ? (
          <>
            <Face onClick={() => setFlip(true)} label="Lật thẻ">
              {listening ? (
                <>
                  <span onClick={(e) => e.stopPropagation()}>
                    <IconBtn icon={Volume2} label="Nghe" size={64} iconSize={28} className="rounded-full bg-violet-soft text-violet" onClick={() => hear(card)} />
                  </span>
                  <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold">Bạn nghe thấy gì?</h1>
                </>
              ) : zh ? (
                <>
                  <h1 lang="zh-Hans" className="font-hanzi font-medium leading-[1.1]" style={{ fontSize: Math.max(44, 110 - it.text.length * 14) }}>
                    {it.text}
                  </h1>
                  <p className="text-[15px] text-ink-2">Đọc to rồi lật thẻ</p>
                </>
              ) : (
                <>
                  <span onClick={(e) => e.stopPropagation()}>
                    <IconBtn icon={Volume2} label="Nghe" size={64} iconSize={28} className="rounded-full bg-violet-soft text-violet" onClick={() => hear(card)} />
                  </span>
                  <h1 className="font-heading tracking-[-0.01em] text-balance text-4xl sm:text-[44px] font-extrabold leading-[1.1] break-words max-w-full">{it.text}</h1>
                  {it.reading && <span className="text-[17px] text-ink-3">{it.reading}</span>}
                  {ex && (
                    <p className="text-[17px] leading-[1.6] text-ink-2">
                      <Example text={ex.text} word={it.text} />
                    </p>
                  )}
                </>
              )}
            </Face>
            <Btn block size={56} kind={zh ? "plum" : "pri"} onClick={() => setFlip(true)}>
              Lật thẻ
            </Btn>
          </>
        ) : (
          <div
            className="flex flex-col min-w-0 flex-1 sm:flex-none"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current == null || verdict != null) return;
              const d = e.changedTouches[0].clientX - touch.current;
              touch.current = null;
              if (Math.abs(d) > 90) rate(d > 0 ? "GOOD" : "AGAIN");
            }}
          >
            <Face>
              {verdict != null && (
                <span className={cn("flex items-center gap-2 text-base font-bold", verdict ? "text-ok" : "text-bad")}>
                  {verdict ? <CircleCheck size={20} aria-hidden /> : <CircleX size={20} aria-hidden />}
                  {verdict ? "Đúng rồi" : typed.trim() ? `Bạn gõ: ${typed}` : "Đáp án"}
                </span>
              )}
              {zh ? <Hanzi text={it.text} pinyin={it.reading} size={56} /> : <h1 className="font-heading tracking-[-0.01em] text-balance text-3xl font-extrabold break-words max-w-full">{it.text}</h1>}
              <span className="text-2xl sm:text-[26px] font-bold text-violet">{it.meaningVi}</span>
              {it.hanViet && <span className="text-base text-ink-2">Hán Việt: {it.hanViet}</span>}
              {ex && (
                <p className="text-base leading-[1.6]">
                  <Example text={ex.text} word={it.text} />
                  <br />
                  <span className="text-ink-2">{ex.translation}</span>
                </p>
              )}
              {zh && [...it.text].length === 1 && <StrokeCanvas char={it.text} mode="show" className="max-w-40" />}
              <IconBtn icon={Volume2} label="Nghe" className="bg-violet-soft text-violet" onClick={() => hear(card)} />
            </Face>
          </div>
        )}
      </main>
      {flip && !quick && (
        <footer className="sticky bottom-0 bg-surface p-4 pb-6 border-t border-line-2">
          <div className="w-full mx-auto max-w-[640px]">
            <p className="text-sm text-ink-2 text-center pb-3">Bạn nhớ tới đâu?</p>
            <div className="grid grid-cols-4 gap-2">
              {RATE.map(({ r, label, cls }, k) => (
                <button key={r} type="button" onClick={() => rate(r)} aria-keyshortcuts={String(k + 1)} className={cn("flex flex-col items-center justify-center gap-1 h-16.5 rounded-[14px] hover:brightness-95", cls)}>
                  <span className="text-base font-bold">{label}</span>
                  <span className="text-xs font-medium">{card.intervals?.[r]}</span>
                </button>
              ))}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
