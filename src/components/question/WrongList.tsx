"use client";

import { Btn, Card, H2, Mixed, P } from "@/components/kit";
import type { GradeResult, PracticeAnswer, PublicQuestion } from "@/types/question";
import { Check, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { answerText } from "./AnswerInput";

/** Các câu đã chấm: câu sai trước, kèm đáp án, giải thích và dẫn chứng (nếu người soạn có nhập). */
export function WrongList({
  questions,
  answers,
  results,
  quote,
  title = "Câu cần xem lại",
}: {
  questions: PublicQuestion[];
  answers: Record<string, PracticeAnswer>;
  results: Record<string, GradeResult>;
  quote?: (q: PublicQuestion) => ReactNode;
  title?: string;
}) {
  const wrong = questions.filter((q) => !results[q.id]?.isCorrect);
  const [all, setAll] = useState(!wrong.length);
  const rows = all ? questions : wrong;
  return (
    <Card className="flex flex-col gap-1">
      <H2>{wrong.length ? title : "Bạn làm đúng hết"}</H2>
      {rows.map((q) => {
        const r = results[q.id];
        return (
          <div key={q.id} className="flex flex-col gap-2.5 py-4 border-b border-line-2 last:border-b-0">
            <h3 className="text-[17px] font-semibold leading-[1.45]">
              {questions.indexOf(q) + 1}. <Mixed>{q.prompt}</Mixed>
            </h3>
            {!r?.isCorrect && (
              <span className="flex items-center items-start gap-2 text-bad">
                <X size={18} aria-hidden /> Bạn chọn: {answerText(q, answers[q.id]) || "bỏ trống"}
              </span>
            )}
            <span className="flex items-center items-start gap-2 text-ok">
              <Check size={18} aria-hidden /> Đáp án: {answerText({ ...q, options: r?.options ?? q.options }, r?.correctAnswerJson)}
            </span>
            {quote?.(q)}
            {r?.explanation && <P>{r.explanation}</P>}
          </div>
        );
      })}
      {wrong.length > 0 && wrong.length < questions.length && (
        <div>
          <Btn kind="txt" onClick={() => setAll(!all)}>
            {all ? "Chỉ hiện câu sai" : "Hiện cả câu đúng"}
          </Btn>
        </div>
      )}
    </Card>
  );
}
