"use client";

import { Area, Bar, Btn, Empty, ErrorState, IconBtn, Loading, Mixed, errorMessage } from "@/components/kit";
import { useAuthStore } from "@/stores/useAuthStore";
import { mapQuestionToParaphrase } from "@/lib/skill-mappers";
import { cn } from "@/lib/utils";
import { questionService } from "@/services/question.service";
import { writingApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck, CircleX, Repeat2, X } from "lucide-react";
import { useState } from "react";

type Out = { ok: boolean; note?: string; samples: string[] };

export function Rewrite() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["rewrite"], queryFn: async () => (await questionService.pagination(0, 30, { questionType: "FILL_BLANK" })).data.map(mapQuestionToParaphrase).filter((x) => x.keyword || x.sampleAnswers.length), refetchOnWindowFocus: false });
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [out, setOut] = useState<Out | null>(null);
  const [busy, setBusy] = useState(false);
  const [right, setRight] = useState(0);
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data.length)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">{q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : <Empty icon={Repeat2} title="Chưa có câu nào để viết lại" action={<Btn href="/writing">Về thư viện viết</Btn>} />}</div>
    );
  const list = q.data;
  const x = list[i];
  if (!x)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <Empty
          icon={CircleCheck}
          tone="ok"
          title={`Đúng ${right} trên ${list.length} câu`}
          action={
            <>
              <Btn kind="sec" onClick={() => { setI(0); setRight(0); }}>
                Làm lại
              </Btn>
              <Btn href="/writing">Về thư viện viết</Btn>
            </>
          }
        />
      </div>
    );

  const check = async () => {
    setBusy(true);
    try {
      const g = await questionService.grade({ questionId: x.id, answerJson: { value: text.trim(), blanks: [text.trim()] } });
      const blanks = (g.correctAnswerJson as { blanks?: (string | string[])[] })?.blanks?.flat() ?? [];
      let r: Out = { ok: g.isCorrect, note: g.explanation ?? undefined, samples: [...new Set([...x.sampleAnswers, ...blanks.map(String)])].slice(0, 3) };
      // Không trùng đáp án có sẵn thì nhờ AI xem câu có giữ nghĩa không
      if (!r.ok && authed)
        try {
          const a = await writingApi.sentenceCheck({ source: x.original, sample: r.samples, answer: text.trim(), language: "en" });
          if (a.available) r = { ok: a.correct, note: a.feedback, samples: a.suggestions.length ? a.suggestions : r.samples };
        } catch {
          /* giữ kết quả so đáp án */
        }
      if (r.ok) setRight((v) => v + 1);
      setOut(r);
    } catch (e) {
      toast(errorMessage(e, "Chưa chấm được câu này."), "error");
    } finally {
      setBusy(false);
    }
  };
  const next = () => {
    setI(i + 1);
    setText("");
    setOut(null);
  };
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="flex items-center gap-3 p-4 w-full mx-auto max-w-[640px]">
        <IconBtn icon={X} label="Thoát" href="/writing" />
        <div className="min-w-0 flex-1">
          <Bar value={((i + (out ? 1 : 0)) / list.length) * 100} h={10} label={`Câu ${i + 1} trên ${list.length}`} />
        </div>
      </header>
      <main className="flex flex-col gap-4.5 p-5 min-w-0 flex-1 w-full mx-auto max-w-[640px] sm:justify-center">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">Viết lại câu, giữ nguyên nghĩa</h1>
        <div className="p-5 rounded-[18px] bg-ground">
          <p className="text-[19px] font-semibold leading-[1.55]">
            <Mixed>{x.original}</Mixed>
          </p>
        </div>
        {(x.keyword || x.targetStructure) && (
          <p className="text-base">
            {x.keyword ? "Dùng: " : "Gợi ý: "}
            <b>{x.keyword || x.targetStructure}</b>
          </p>
        )}
        <Area label="Câu của bạn" lang="en" rows={3} value={text} disabled={!!out} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        {out && (
          <div role="status" className={cn("flex items-center items-start gap-3 p-4 rounded-[16px] text-[15px] font-semibold leading-[1.5]", out.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
            {out.ok ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
            <div className="flex flex-col gap-1">
              <span>
                {out.ok ? "Đúng." : "Chưa khớp."} {out.note}
              </span>
              {!out.ok && out.samples.map((t) => <span key={t} className="font-medium">{t}</span>)}
            </div>
          </div>
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[640px]">
        {out ? (
          <Btn size={56} block onClick={next}>
            {i + 1 < list.length ? "Câu tiếp theo" : "Xem kết quả"}
          </Btn>
        ) : (
          <>
            <Btn size={56} block loading={busy} disabled={!text.trim()} onClick={() => void check()}>
              Kiểm tra
            </Btn>
            <Btn kind="txt" block onClick={next}>
              Bỏ qua câu này
            </Btn>
          </>
        )}
      </footer>
    </div>
  );
}
