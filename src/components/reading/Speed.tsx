"use client";

import { Bar, Btn, Empty, ErrorState, Loading, Select } from "@/components/kit";
import { QuizReview, QuizRun, type QuizQ, type QuizRes } from "@/components/practice/QuizRun";
import { typeOf } from "@/components/question/AnswerInput";
import { PageHead, Room } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { questionService } from "@/services/question.service";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpenText, Pause, Play, RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { paragraphsOf } from "./Room";

/** Cắt bài thành cụm 2 đến 4 từ, ngắt ở dấu câu. */
function chunk(text: string) {
  const out: string[] = [];
  let cur: string[] = [];
  for (const w of text.split(/\s+/).filter(Boolean)) {
    cur.push(w);
    if (cur.length >= 3 || /[.,;:!?”"]$/.test(w)) {
      out.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) out.push(cur.join(" "));
  return out;
}

export function SpeedReading() {
  const router = useRouter();
  const wanted = useSearchParams().get("id");
  const list = useQuery({ queryKey: ["reading-speed-list"], queryFn: async () => (await questionService.paginationGroups(0, 50, { stimulusType: "passage" })).data });
  const id = wanted || list.data?.[0]?.id;
  const q = useQuery({ queryKey: ["group", id], queryFn: () => questionService.getGroup(id!), enabled: !!id });
  const g = q.data;
  const chunks = useMemo(() => (g ? chunk(paragraphsOf(g).map((p) => p.text).join(" ")) : []), [g]);
  const quiz: QuizQ[] = useMemo(
    () => (g?.questions ?? []).filter((x) => typeOf(x) === "SINGLE_CHOICE" && x.options?.length).slice(0, 3).map((x) => ({ id: x.id, title: "Bạn hiểu được bao nhiêu?", question: x.prompt, options: x.options!.map((o) => ({ key: o.optionKey, text: o.content })) })),
    [g],
  );
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const [wpm, setWpm] = useState(180);
  const [stage, setStage] = useState<"read" | "quiz" | "end">("read");
  const [res, setRes] = useState<QuizRes[]>([]);

  useEffect(() => {
    setI(0);
    setOn(false);
    setStage("read");
  }, [id]);
  useEffect(() => {
    if (!on || !chunks[i]) return;
    const n = chunks[i].split(" ").length;
    const pause = /[.!?”"]$/.test(chunks[i]) ? 1.35 : 1;
    const t = setTimeout(
      () => {
        if (i + 1 < chunks.length) return setI(i + 1);
        setOn(false);
        setStage(quiz.length ? "quiz" : "end");
      },
      (n / wpm) * 60000 * pause,
    );
    return () => clearTimeout(t);
  }, [on, i, wpm, chunks, quiz.length]);

  if (list.isPending || (id && q.isPending)) return <Loading className="min-h-dvh bg-ground" />;
  const err = list.error || q.error;
  if (err)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={err} onRetry={() => void (list.error ? list.refetch() : q.refetch())} />
      </div>
    );
  if (!g || !chunks.length)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <Empty icon={BookOpenText} title="Chưa có bài đọc nào" action={<Btn href="/reading">Về thư viện đọc</Btn>} />
      </div>
    );
  if (stage === "quiz")
    return (
      <QuizRun
        questions={quiz}
        exit="/reading"
        tone="violet"
        grade={async (x, pick) => {
          const r = await questionService.grade({ questionId: x.id, answerJson: { optionKey: pick } });
          return { ok: r.isCorrect, correct: String((r.correctAnswerJson as { optionKey?: string })?.optionKey ?? ""), explain: r.explanation ?? undefined };
        }}
        onDone={(r) => {
          setRes(r);
          setStage("end");
        }}
      />
    );
  if (stage === "end")
    return (
      <main className="flex flex-col gap-6 min-h-dvh bg-ground text-ink p-4 sm:p-8">
        <div className="flex flex-col gap-6 w-full mx-auto max-w-[900px]">
          <PageHead
            back="/reading"
            title={res.length ? `Hiểu ${res.filter((r) => r.ok).length} trên ${res.length} câu` : "Đọc xong rồi"}
            desc={`${g.title}, ${wpm} từ mỗi phút.`}
            actions={
              <>
                <Btn
                  kind="sec"
                  onClick={() => {
                    setI(0);
                    setStage("read");
                    setRes([]);
                  }}
                >
                  Đọc lại
                </Btn>
                <Btn href="/reading">Bài khác</Btn>
              </>
            }
          />
          {res.length > 0 && <QuizReview results={res} />}
        </div>
      </main>
    );
  return (
    <Room title="Đọc tốc độ" desc={g.title ?? ""} back="/reading" exitIcon={ArrowLeft} exitLabel="Về thư viện đọc">
      <div className="flex flex-col items-center justify-center text-center gap-8 sm:gap-10 min-w-0 flex-1 p-5 sm:p-8">
        <p className="font-heading tracking-[-0.01em] text-balance text-3xl sm:text-[52px] font-bold leading-[1.3] max-w-200 min-h-40 flex items-center justify-center flex-wrap" aria-live="off">
          <span>
            {chunks[i - 1] && <span className="text-ink-3 opacity-85">{chunks[i - 1]} </span>}
            <span>{chunks[i]}</span>
            {chunks[i + 1] && <span className="text-ink-3 opacity-85"> {chunks[i + 1]}</span>}
          </span>
        </p>
        <div className="w-full max-w-140">
          <Bar value={((i + 1) / chunks.length) * 100} tone="violet" h={10} label="Tiến độ đọc" />
        </div>
        <div className="flex flex-col gap-2.5 w-full max-w-105">
          <label htmlFor="wpm" className="flex items-center justify-between text-base font-semibold">
            <span>Tốc độ</span>
            <span className="tabular-nums">{wpm} từ/phút</span>
          </label>
          <input id="wpm" type="range" min={80} max={400} step={10} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} className="w-full h-11 accent-[var(--violet)]" />
        </div>
        <div className="flex items-center gap-3">
          <Btn
            kind="sec"
            icon={RotateCcw}
            onClick={() => {
              setI(0);
              setOn(true);
            }}
          >
            Đọc lại
          </Btn>
          <Btn icon={on ? Pause : Play} onClick={() => setOn(!on)}>
            {on ? "Tạm dừng" : i ? "Đọc tiếp" : "Bắt đầu"}
          </Btn>
        </div>
        {(list.data?.length ?? 0) > 1 && !on && (
          <Select label="Chọn bài đọc" wrapClassName="w-full max-w-105 text-left" value={g.id} options={(list.data ?? []).map((x) => ({ value: x.id, label: x.title ?? "Bài đọc" }))} onChange={(e) => router.replace(`/reading/speed?id=${e.target.value}`)} />
        )}
      </div>
    </Room>
  );
}
