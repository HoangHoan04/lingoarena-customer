"use client";

import { Bar, Btn, Card, ErrorState, H2, Loading, Mixed, Segmented, Stat, Toggle } from "@/components/kit";
import { AnswerInput } from "@/components/question/AnswerInput";
import { WrongList } from "@/components/question/WrongList";
import { useGroupQuiz } from "@/components/question/useGroupQuiz";
import { PageHead, Room } from "@/components/shell";
import { clock } from "@/hooks/useCountdown";
import { cn } from "@/lib/utils";
import { questionService } from "@/services/question.service";
import { useAuthStore } from "@/stores/useAuthStore";
import type { PublicQuestion, QuestionGroup } from "@/types/question";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { wordCount } from "./Library";
import { Readable, WordLookup, type Gloss } from "./Lookup";

export const paragraphsOf = (g: QuestionGroup) =>
  g.segments?.length
    ? g.segments.map((s) => ({ label: s.label, text: s.text, vi: s.translationVi }))
    : (g.passageText || "").split(/\n{2,}/).filter((t) => t.trim() && !/^-{3,}$/.test(t.trim())).map((text) => ({ label: null, text, vi: null }));

const quoteOf = (q: PublicQuestion) => {
  const j = q.contentJson as Record<string, unknown> | null | undefined;
  const t = j?.evidence || j?.quote;
  return t ? <blockquote className="m-0 p-4 rounded-[14px] bg-gold-soft text-base leading-[1.6]">“{String(t)}”</blockquote> : null;
};

function Reader({ g }: { g: QuestionGroup }) {
  const questions = useMemo(() => g.questions ?? [], [g]);
  const quiz = useGroupQuiz(questions);
  const paras = paragraphsOf(g);
  const words = wordCount(g);
  const limit = (g.recommendedTimeMin || Math.max(5, Math.round(words / 100) + questions.length)) * 60;
  const [bi, setBi] = useState(false);
  const [tab, setTab] = useState<"text" | "quiz">("text");
  const [word, setWord] = useState<string | null>(null);
  const [looked, setLooked] = useState<string[]>([]);
  const [sec, setSec] = useState(0);
  const started = useRef(0);
  const known: Gloss[] = (g.keyVocabJson ?? []).map((k) => ({ text: String(k.word || k.headword || ""), reading: k.phonetic ? String(k.phonetic) : undefined, meaningVi: String(k.meaningVi || k.meaning || "") }));
  const hasVi = paras.some((p) => p.vi);
  const running = !quiz.results;
  useEffect(() => {
    if (!running) return;
    started.current = Date.now() - sec * 1000;
    const t = setInterval(() => setSec(Math.floor((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  if (quiz.results) {
    const wpm = Math.round(words / Math.max(0.5, sec / 60));
    return (
      <main className="flex flex-col gap-6 min-h-dvh bg-ground text-ink p-4 sm:p-8">
        <div className="flex flex-col gap-6 w-full mx-auto max-w-[1000px]">
          <PageHead
            back="/reading"
            title={`${quiz.right} trên ${questions.length} câu đúng`}
            desc={g.title}
            actions={
              <>
                <Btn
                  kind="sec"
                  onClick={() => {
                    quiz.reset();
                    setSec(0);
                    setTab("text");
                  }}
                >
                  Làm lại
                </Btn>
                <Btn href="/reading">Bài khác</Btn>
              </>
            }
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
            <Stat label="Tốc độ đọc" value={`${wpm} từ/phút`} hint="Tính cả lúc trả lời câu hỏi" />
            <Stat label="Thời gian" value={clock(sec)} hint={`Gợi ý ${Math.round(limit / 60)} phút`} />
            <Stat label="Từ đã tra" value={looked.length} hint={looked.slice(0, 3).join(", ") || "Trong bài này"} />
          </div>
          <WrongList questions={questions} answers={quiz.answers} results={quiz.results} quote={quoteOf} />
          <Card className="flex flex-col gap-4">
            <H2>Đọc lại bài</H2>
            {paras.map((p, i) => (
              <p key={i} className="text-[17px] leading-[1.8]">
                <Mixed>{p.text}</Mixed>
                {p.vi && <span className="block text-ink-2 text-base">{p.vi}</span>}
              </p>
            ))}
          </Card>
        </div>
      </main>
    );
  }

  const left = limit - sec;
  return (
    <Room
      title={g.title}
      desc={[g.examType?.name, `${words} từ`].filter(Boolean).join(", ")}
      back="/reading"
      exitIcon={ArrowLeft}
      exitLabel="Về thư viện đọc"
      time={left >= 0 ? clock(left) : `+${clock(-left)}`}
      timeHot={left < 60}
      mid={
        hasVi && (
          <label className="flex items-center gap-2.5 text-sm font-semibold">
            Song ngữ
            <Toggle checked={bi} onChange={setBi} label="Song ngữ" />
          </label>
        )
      }
      foot={
        <>
          <div className="min-w-0 flex-1 flex items-center gap-3 min-w-40">
            <span className="text-[15px] text-ink-2 whitespace-nowrap">
              {quiz.done} trên {questions.length} câu
            </span>
            <span className="hidden sm:block w-40">
              <Bar value={(quiz.done / Math.max(1, questions.length)) * 100} />
            </span>
          </div>
          <Btn loading={quiz.busy} disabled={!quiz.done} onClick={() => void quiz.submit()}>
            Nộp bài
          </Btn>
        </>
      }
    >
      <div className="p-3 bg-surface border-b border-line-2 lg:hidden sticky top-16 z-10">
        <Segmented
          value={tab}
          onChange={setTab}
          items={[
            { value: "text", label: "Bài đọc" },
            { value: "quiz", label: `Câu hỏi ${quiz.done}/${questions.length}` },
          ]}
        />
      </div>
      <div className="grid min-w-0 flex-1 lg:grid-cols-2">
        <article className={cn("flex flex-col gap-4.5 p-5 sm:p-8 bg-surface lg:border-r border-line-2 lg:h-[calc(100dvh-137px)] lg:overflow-y-auto", tab !== "text" && "hidden lg:flex")}>
          <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[28px] font-bold">{g.title}</h1>
          {g.instructions && <p className="text-[15px] text-ink-2 leading-[1.55]">{g.instructions}</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(g.imageUrl || g.coverImageUrl) && <img src={g.imageUrl || g.coverImageUrl || ""} alt="" className="rounded-[16px] w-full max-h-80 object-cover" />}
          {paras.map((p, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <p className="text-lg leading-[1.8]">
                {p.label && <b className="text-brand">{p.label}. </b>}
                <Readable
                  text={p.text}
                  active={word}
                  onWord={(w) => {
                    setWord(w);
                    setLooked((l) => (l.includes(w) ? l : [...l, w]));
                  }}
                />
              </p>
              {bi && p.vi && <p className="text-base leading-[1.65] text-ink-2">{p.vi}</p>}
            </div>
          ))}
        </article>
        <div className={cn("flex flex-col gap-5 p-4 sm:p-8 lg:h-[calc(100dvh-137px)] lg:overflow-y-auto", tab !== "quiz" && "hidden lg:flex")}>
          {questions.map((q, k) => (
            <Card key={q.id} className="flex flex-col gap-3.5">
              <h2 className="text-lg font-bold leading-[1.45]">
                {k + 1}. <Mixed>{q.prompt}</Mixed>
              </h2>
              <AnswerInput question={q} value={quiz.answers[q.id]} onChange={(a) => quiz.set(q.id, a)} compact />
            </Card>
          ))}
          {!questions.length && <p className="text-base text-ink-2">Bài đọc này chưa có câu hỏi. Bạn vẫn đọc và tra từ được.</p>}
        </div>
      </div>
      <WordLookup word={word} onClose={() => setWord(null)} known={known} />
    </Room>
  );
}

export function ReadingRoom({ id }: { id: string }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const q = useQuery({ queryKey: ["group", id], queryFn: () => questionService.getGroup(id), refetchOnWindowFocus: false });
  useEffect(() => {
    if (authed && q.data) questionService.startGroupSession(id).catch(() => undefined);
  }, [authed, id, q.data]);
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài đọc" />
      </div>
    );
  return <Reader g={q.data} />;
}
