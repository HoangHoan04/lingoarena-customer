"use client";

import { Choices } from "@/components/exercise/parts";
import { Bar, Btn, H2, IconBtn, Mixed, P } from "@/components/kit";
import { cn } from "@/lib/utils";
import { Check, CircleCheck, CircleX, X } from "lucide-react";
import { useState, type ReactNode } from "react";

export type QuizQ = {
  id: string;
  title?: string;
  question: string;
  options: { key: string; text: string }[];
  correct?: string;
  explain?: string;
  quote?: string;
};
export type QuizRes = { q: QuizQ; pick: string; ok: boolean; correct?: string; explain?: string };

/** Lượt trắc nghiệm từng câu, chấm tại chỗ hoặc qua máy chủ (`grade`). */
export function QuizRun({
  questions,
  exit,
  tone = "brand",
  grade,
  onDone,
  extra,
}: {
  questions: QuizQ[];
  exit: string;
  tone?: "brand" | "violet" | "gold";
  grade?: (q: QuizQ, pick: string) => Promise<{ ok: boolean; correct?: string; explain?: string }>;
  onDone: (r: QuizRes[]) => void;
  extra?: (q: QuizQ) => ReactNode;
}) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string>();
  const [res, setRes] = useState<QuizRes[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const q = questions[i];
  const cur = res[i];

  const go = async () => {
    if (cur) {
      if (i + 1 >= questions.length) return onDone(res);
      setPick(undefined);
      return setI(i + 1);
    }
    if (!pick) return;
    setErr(false);
    try {
      setBusy(true);
      const g = grade ? await grade(q, pick) : { ok: pick === q.correct, correct: q.correct, explain: q.explain };
      setRes((r) => [...r, { q, pick, ...g }]);
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh bg-ground text-ink">
      <header className="flex items-center gap-3 px-4 pt-4 w-full mx-auto max-w-[640px]">
        <IconBtn icon={X} label="Thoát" href={exit} />
        <div className="min-w-0 flex-1">
          <Bar value={(i / questions.length) * 100} tone={tone} h={10} />
        </div>
        <span className="text-sm font-semibold text-ink-2 tabular-nums">
          {i + 1}/{questions.length}
        </span>
      </header>
      <main className="flex flex-col min-w-0 flex-1 p-5 gap-4.5 w-full mx-auto max-w-[640px] sm:justify-center">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">{q.title || "Chọn đáp án đúng"}</h1>
        <section className="flex flex-col justify-center text-center gap-2.5 p-6 rounded-[28px] bg-surface border-2 border-line-2 min-h-40">
          <p className="text-xl sm:text-[22px] font-semibold leading-[1.55]">
            <Mixed>{q.question}</Mixed>
          </p>
          {extra?.(q)}
        </section>
        <Choices options={q.options} value={pick} onPick={setPick} locked={!!cur} correctKey={cur?.correct ?? (cur?.ok ? cur.pick : undefined)} tone="brand" />
      </main>
      <footer className="w-full mx-auto max-w-[640px] p-5 pb-7 flex flex-col gap-2.5">
        {cur && (
          <div role="status" className={cn("flex items-center items-start gap-2.5 p-4 rounded-[16px]", cur.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
            {cur.ok ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
            <div className="flex flex-col gap-1 text-base leading-[1.5]">
              <b>{cur.ok ? "Đúng rồi" : `Đáp án: ${q.options.find((o) => o.key === cur.correct)?.text ?? ""}`}</b>
              {cur.explain && <span className="text-ink text-[15px]">{cur.explain}</span>}
            </div>
          </div>
        )}
        {err && <p className="text-[15px] text-bad text-center">Chưa chấm được, kiểm tra mạng rồi thử lại.</p>}
        <Btn block size={56} loading={busy} disabled={!pick} kind={!cur ? "pri" : cur.ok ? "ok" : "bad"} onClick={go}>
          {cur ? (i + 1 >= questions.length ? "Xem kết quả" : "Tiếp tục") : "Kiểm tra"}
        </Btn>
      </footer>
    </div>
  );
}

const text = (q: QuizQ, k?: string) => q.options.find((o) => o.key === k)?.text ?? k ?? "";

/** Danh sách câu đã làm: mặc định chỉ hiện câu sai. */
export function QuizReview({ results, title }: { results: QuizRes[]; title?: string }) {
  const wrong = results.filter((r) => !r.ok);
  const [all, setAll] = useState(wrong.length === 0);
  const rows = all ? results : wrong;
  return (
    <section className="flex flex-col px-5 sm:px-6 py-2 rounded-[20px] bg-surface border border-line-2">
      {title && <H2 className="pt-4">{title}</H2>}
      {rows.map((r) => (
        <div key={r.q.id} className="flex flex-col gap-2 py-4.5 border-b border-line-2 last:border-b-0">
          <h3 className="text-[17px] font-semibold leading-[1.45]">
            <Mixed>{r.q.question}</Mixed>
          </h3>
          {!r.ok && (
            <span className="flex items-center items-start gap-2 text-[15px] text-bad">
              <X size={18} aria-hidden /> Bạn chọn: {text(r.q, r.pick) || "bỏ trống"}
            </span>
          )}
          {(r.ok || r.correct) && (
            <span className="flex items-center items-start gap-2 text-[15px] text-ok">
              <Check size={18} aria-hidden /> Đáp án: {text(r.q, r.correct ?? r.pick)}
            </span>
          )}
          {r.q.quote && <blockquote className="m-0 p-4 rounded-[14px] bg-gold-soft text-base leading-[1.6]">“{r.q.quote}”</blockquote>}
          {r.explain && <P>{r.explain}</P>}
        </div>
      ))}
      {wrong.length > 0 && wrong.length < results.length && (
        <div className="py-2">
          <Btn kind="txt" onClick={() => setAll(!all)}>
            {all ? "Chỉ hiện câu sai" : "Hiện cả câu đúng"}
          </Btn>
        </div>
      )}
    </section>
  );
}
