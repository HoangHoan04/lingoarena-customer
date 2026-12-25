"use client";

import { Choices, MicBtn } from "@/components/exercise/parts";
import { PronReport, VoiceConsent } from "@/components/exercise/views-voice";
import { Bar, Btn, Card, ErrorState, Field, GuestGate, IconBtn, ListRow, Loading, Mixed, Wave } from "@/components/kit";
import { useAssess } from "@/hooks/useAssess";
import { matchText } from "@/lib/exercise/grade";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { buildClozeSentence } from "@/lib/vocab";
import { vocabularyService } from "@/services/vocabulary.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { VocabWord } from "@/types/vocabulary";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX, RotateCcw, Volume2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDeck } from "./Deck";
import { HearBtn, formatIpa, hearWord } from "./shared";

export type StudyMode = "flashcard" | "quiz" | "fill" | "reverse" | "shadowing";
const OLD: Record<string, StudyMode> = { FLASHCARD: "flashcard", QUIZ: "quiz", FILL_BLANK: "fill", QUIZ_REVERSE: "reverse", REPEAT: "shadowing" };
const LIMIT = 20;

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const Big = ({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) => (
  <section className={cn("relative flex flex-col items-center justify-center text-center gap-4 min-w-0 flex-1 p-6 rounded-[28px] bg-surface border-2 border-line-2 min-h-75", onClick && "cursor-pointer")}>
    {onClick && <button type="button" aria-label={label} onClick={onClick} className="absolute inset-0 rounded-[28px]" />}
    {children}
  </section>
);

const Frame = ({ title, foot, children }: { title: ReactNode; foot: ReactNode; children: ReactNode }) => (
  <>
    <main className="flex flex-col min-w-0 flex-1 p-5 gap-4.5 w-full mx-auto max-w-[640px] sm:justify-center">
      <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">{title}</h1>
      {children}
    </main>
    <footer className="w-full mx-auto max-w-[640px] p-5 pb-7 flex flex-col gap-2.5">{foot}</footer>
  </>
);

type Props = { w: VocabWord; pool: VocabWord[]; mode: StudyMode; done: (ok: boolean, optionId?: string) => void };

function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div role="status" className={cn("flex items-center items-start gap-2.5 p-4 rounded-[16px]", ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
      {ok ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
      <div className="flex flex-col gap-1 text-base leading-[1.5] font-semibold">{children}</div>
    </div>
  );
}

function Flash({ w, done }: Props) {
  const [flip, setFlip] = useState(false);
  const ex = w.examples?.[0];
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("button,a,input")) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlip((f) => !f);
      } else if (e.key === "1" || e.key === "ArrowLeft") done(false);
      else if (e.key === "2" || e.key === "ArrowRight") done(true);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <Frame
      title="Bạn còn nhớ nghĩa chứ?"
      foot={
        <div className="flex items-center gap-2.5">
          <Btn kind="badt" size={56} className="flex-1" onClick={() => done(false)}>
            Chưa nhớ
          </Btn>
          <Btn kind="ok" size={56} className="flex-1" onClick={() => done(true)}>
            Đã nhớ
          </Btn>
        </div>
      }
    >
      <Big onClick={() => setFlip(!flip)} label={flip ? "Xem mặt từ" : "Xem nghĩa"}>
        <h2 className="font-heading tracking-[-0.01em] text-balance text-4xl sm:text-[40px] font-extrabold break-words max-w-full">
          <Mixed>{w.headword}</Mixed>
        </h2>
        {formatIpa(w) && <span className="text-[17px] text-ink-3">{formatIpa(w)}</span>}
        {flip ? (
          <>
            <span className="text-2xl font-bold text-brand">{w.meaningVi}</span>
            {ex && (
              <p className="text-base leading-[1.6]">
                <Mixed>{ex.sentence}</Mixed>
                <br />
                <span className="text-ink-2">{ex.translation}</span>
              </p>
            )}
          </>
        ) : (
          <>
            <span className="relative">
              <HearBtn word={w} size={64} className="bg-brand-soft text-brand" />
            </span>
            <span className="text-[15px] text-ink-2">Chạm để xem nghĩa</span>
          </>
        )}
      </Big>
    </Frame>
  );
}

function Quiz({ w, pool, mode, done }: Props) {
  const rev = mode === "reverse";
  const [pick, setPick] = useState<string>();
  const [locked, setLocked] = useState(false);
  const [options] = useState(() => {
    if (!rev && w.quiz?.options?.length) return w.quiz.options.map((o) => ({ key: o.id, text: o.text }));
    const text = (x: VocabWord) => (rev ? x.headword : x.meaningVi);
    const others = shuffle(pool.filter((x) => x.id !== w.id && text(x) !== text(w))).sort((a, b) => Number(b.partOfSpeech === w.partOfSpeech) - Number(a.partOfSpeech === w.partOfSpeech));
    return shuffle([w, ...others.slice(0, 3)]).map((x) => ({ key: x.id, text: text(x) }));
  });
  const ok = pick === w.id;
  return (
    <Frame
      title={rev ? `Từ nào nghĩa là “${w.meaningVi}”?` : <Mixed>{`“${w.headword}” nghĩa là gì?`}</Mixed>}
      foot={
        <>
          {locked && (
            <Verdict ok={ok}>
              {ok ? "Đúng rồi" : `Đáp án: ${rev ? w.headword : w.meaningVi}`}
              {w.examples?.[0] && <span className="font-normal text-[15px] text-ink">{w.examples[0].sentence}</span>}
            </Verdict>
          )}
          <Btn block size={56} disabled={!pick} kind={!locked ? "pri" : ok ? "ok" : "bad"} onClick={() => { if (!locked) { setLocked(true); hearWord(w); } else done(ok, rev ? undefined : pick); }}>
            {locked ? "Tiếp tục" : "Kiểm tra"}
          </Btn>
        </>
      }
    >
      <Choices options={options} value={pick} onPick={setPick} locked={locked} correctKey={w.id} tone={hasHan(w.headword) ? "plum" : "brand"} />
    </Frame>
  );
}

function Fill({ w, done }: Props) {
  const c = useMemo(() => buildClozeSentence(w), [w]);
  const [v, setV] = useState("");
  const [near, setNear] = useState(false);
  const [ok, setOk] = useState<boolean | null>(null);
  const ex = w.examples?.[0];
  const check = () => {
    if (ok != null) return done(ok);
    if (!v.trim()) return;
    const m = matchText(v, [c.answer, w.headword], { typo: true });
    // Lệch một ký tự thì cho sửa lại một lần
    if (m.ok && m.typo && !near) return setNear(true);
    setOk(m.ok);
    hearWord(w);
  };
  return (
    <Frame
      title="Điền từ còn thiếu"
      foot={
        <>
          {ok != null && <Verdict ok={ok}>{ok ? "Đúng rồi" : <Mixed>{`Đáp án: ${c.answer}`}</Mixed>}</Verdict>}
          <Btn block size={56} disabled={!v.trim() && ok == null} kind={ok == null ? "pri" : ok ? "ok" : "bad"} onClick={check}>
            {ok == null ? "Kiểm tra" : "Tiếp tục"}
          </Btn>
          {ok == null && (
            <Btn block kind="txt" onClick={() => setOk(false)}>
              Không nhớ
            </Btn>
          )}
        </>
      }
    >
      <Big>
        <p className="text-xl sm:text-[22px] leading-[1.6]">
          <Mixed>{c.before}</Mixed>
          <span className="font-bold text-brand">{ok != null ? c.answer : "______"}</span>
          <Mixed>{c.after}</Mixed>
        </p>
        <p className="text-base text-ink-2">{(c.hasExample && ex?.translation) || w.meaningVi}</p>
        {c.hasExample && <p className="text-sm text-ink-3">Nghĩa của từ: {w.meaningVi}</p>}
      </Big>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <Field
          label="Từ còn thiếu"
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={v}
          readOnly={ok != null}
          hint={near && ok == null ? "Gần đúng rồi, xem lại một chữ cái nhé." : undefined}
          onChange={(e) => setV(e.target.value)}
          className="h-13.5"
        />
      </form>
    </Frame>
  );
}

function Shadow({ w, done }: Props) {
  const ex = w.examples?.[0];
  const text = ex?.sentence || w.headword;
  const { voice, busy, res, clear } = useAssess(text);
  const play = (rate = 1) => speak(text, hasHan(text) ? "zh-Hans" : "en", { rate });
  useEffect(() => {
    play();
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const graded = res?.result.available ? res.result : null;
  return (
    <Frame
      title="Nghe rồi nói lại"
      foot={
        res ? (
          <div className="flex items-center gap-2.5">
            <Btn kind="sec" size={56} className="flex-1" onClick={clear}>
              Nói lại
            </Btn>
            <Btn size={56} className="flex-1" onClick={() => done(graded ? (graded.passed ?? (graded.score ?? 0) >= 60) : true)}>
              Tiếp tục
            </Btn>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center">
              <MicBtn tone={hasHan(text) ? "plum" : "brand"} on={voice.on} busy={busy} onClick={voice.toggle} />
            </div>
            <Btn block kind="txt" onClick={() => done(true)}>
              Tôi chỉ nghe, bỏ qua phần nói
            </Btn>
          </>
        )
      }
    >
      <Big>
        <h2 className="font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[28px] font-bold leading-[1.3]">
          <Mixed>{text}</Mixed>
        </h2>
        <p className="text-base text-ink-2">{ex?.translation || w.meaningVi}</p>
        <IconBtn icon={Volume2} label="Nghe mẫu" size={64} iconSize={28} className="bg-brand-soft text-brand" onClick={() => play()} />
        {voice.on && (
          <div className="w-full px-2.5 flex items-center">
            <Wave bars={30} tone="ok" h={44} levels={voice.levels} />
          </div>
        )}
        {voice.transcript && voice.on && <p className="text-[15px] text-ink-2">{voice.transcript}</p>}
      </Big>
      {res && graded && (
        <Card>
          <PronReport result={graded} text={text} mine={res.mine} compact />
        </Card>
      )}
      {res && !graded && (
        <Btn kind="sec" onClick={() => void new Audio(res.mine).play()}>
          Nghe lại bạn nói
        </Btn>
      )}
      <VoiceConsent open={voice.asking} onAgree={voice.agree} onSkip={voice.refuse} />
    </Frame>
  );
}

const VIEW = { flashcard: Flash, quiz: Quiz, reverse: Quiz, fill: Fill, shadowing: Shadow };

function Run({ slug, mode, topic }: { slug: string; mode: StudyMode; topic?: string }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const deck = useDeck(slug);
  const [round, setRound] = useState(0);
  const s = useQuery({
    queryKey: ["vocab-session", slug, mode, topic, round],
    queryFn: () => vocabularyService.startSession(deck.data!.id, mode === "quiz" ? "QUIZ" : "FLASHCARD", LIMIT, topic),
    enabled: authed && !!deck.data,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState<VocabWord[]>([]);
  const [end, setEnd] = useState(false);
  const at = useRef(0);
  useEffect(() => {
    at.current = Date.now();
  }, [i, s.data]);

  const err = deck.error || s.error;
  if (err)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <ErrorState error={err} onRetry={() => void (deck.error ? deck.refetch() : s.refetch())} title="Chưa mở được phiên học" />
      </div>
    );
  if (!s.data) return <Loading className="min-h-dvh bg-surface" />;
  const cards = s.data.cards;
  const w = cards[i];
  const total = cards.length;

  if (end) {
    const ok = total - wrong.length;
    return (
      <div className="flex flex-col min-h-dvh bg-surface text-ink">
        <main className="flex flex-col items-center justify-center text-center gap-5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[520px]">
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold leading-[1.12]">
            {ok} trên {total} từ
          </h1>
          <p className="text-[17px] leading-[1.55] text-ink-2">{wrong.length ? `${wrong.length} từ chưa nhớ sẽ quay lại sớm trong lịch ôn.` : "Bạn nhớ hết cả lượt này."}</p>
          <div className="w-full px-2.5">
            <Bar value={(ok / total) * 100} tone="ok" h={14} />
          </div>
          {wrong.length > 0 && (
            <Card className="w-full py-1 sm:py-1">
              {wrong.map((x) => (
                <ListRow key={x.id} icon={RotateCcw} tone="bad" title={<Mixed>{x.headword}</Mixed>} desc={x.meaningVi} right={<HearBtn word={x} />} />
              ))}
            </Card>
          )}
        </main>
        <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[520px]">
          <Btn
            block
            size={56}
            onClick={() => {
              setI(0);
              setWrong([]);
              setEnd(false);
              setRound(round + 1);
            }}
          >
            Học lượt tiếp
          </Btn>
          <Btn block kind="txt" href={`/vocabulary/${slug}`}>
            Về bộ thẻ
          </Btn>
        </footer>
      </div>
    );
  }

  const done = (ok: boolean, optionId?: string) => {
    if (!ok) setWrong((x) => [...x, w]);
    vocabularyService
      .answer(s.data.sessionId, { vocabularyId: w.id, ...(optionId ? { optionId } : { rating: ok ? "GOOD" : "AGAIN" }), responseTimeMs: Date.now() - at.current })
      .then(() => {
        if (i + 1 < total) return;
        return vocabularyService.complete(s.data.sessionId).then(() => {
          void qc.invalidateQueries({ queryKey: ["deck", slug] });
          void qc.invalidateQueries({ queryKey: ["decks"] });
          void qc.invalidateQueries({ queryKey: ["review"] });
        });
      })
      .catch(() => toast("Mất kết nối, từ vừa rồi chưa ghi được.", "error"));
    if (i + 1 < total) setI(i + 1);
    else setEnd(true);
  };
  const View = VIEW[mode];
  return (
    <div className="flex flex-col min-h-dvh bg-ground text-ink">
      <header className="flex items-center gap-3 px-4 pt-4 w-full mx-auto max-w-[640px]">
        <IconBtn icon={X} label="Thoát" href={`/vocabulary/${slug}`} />
        <div className="min-w-0 flex-1">
          <Bar value={(i / total) * 100} h={10} />
        </div>
        <span className="text-sm font-semibold text-ink-2 tabular-nums">
          {i + 1}/{total}
        </span>
      </header>
      <View key={`${round}-${i}`} w={w} pool={deck.data?.words?.length ? deck.data.words : cards} mode={mode} done={done} />
    </div>
  );
}

export function StudyView({ id: slug }: { id: string }) {
  const sp = useSearchParams();
  const raw = sp.get("mode") || "flashcard";
  const mode = OLD[raw.toUpperCase()] ?? ((raw in VIEW ? raw : "flashcard") as StudyMode);
  return (
    <GuestGate title="Đăng nhập để học bộ thẻ">
      <Run key={mode} slug={slug} mode={mode} topic={sp.get("topic") || undefined} />
    </GuestGate>
  );
}
