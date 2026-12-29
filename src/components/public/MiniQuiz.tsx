"use client";

import { Choices } from "@/components/exercise/parts";
import { Btn, Card, H2, Mixed, P } from "@/components/kit";
import type { MiniQ } from "@/lib/word-text";
import { useState } from "react";

/** Vài câu làm thử ngay trên trang, không cần đăng nhập. */
export function MiniQuiz({ questions, title = "Làm thử ngay", nextHref = "/start/language", nextLabel = "Học tiếp miễn phí" }: { questions: MiniQ[]; title?: string; nextHref?: string; nextLabel?: string }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string>();
  const [right, setRight] = useState(0);
  if (!questions.length) return null;
  const q = questions[i];
  if (!q)
    return (
      <Card className="flex flex-col gap-3.5 sm:p-7" aria-label={title}>
        <H2>
          Bạn đúng {right} trên {questions.length} câu
        </H2>
        <P>Muốn nhớ lâu thì gặp lại từ và mẫu câu này sau vài ngày. LingoArena xếp lịch ôn đó cho bạn.</P>
        <div className="flex items-center flex-wrap gap-2.5">
          <Btn href={nextHref}>{nextLabel}</Btn>
          <Btn
            kind="sec"
            onClick={() => {
              setI(0);
              setRight(0);
            }}
          >
            Làm lại
          </Btn>
        </div>
      </Card>
    );
  const ok = pick === q.correct;
  return (
    <Card className="flex flex-col gap-4 sm:p-7" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <H2>{title}</H2>
        <span className="text-sm text-ink-3">
          Câu {i + 1} trên {questions.length}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-ink-3">{q.title}</span>
        <p className="text-xl font-semibold">
          <Mixed>{q.question}</Mixed>
        </p>
      </div>
      <Choices
        options={q.options}
        value={pick}
        onPick={(k) => {
          if (pick) return;
          setPick(k);
          if (k === q.correct) setRight((n) => n + 1);
        }}
        tone="brand"
        correctKey={q.correct}
        locked={!!pick}
      />
      <div aria-live="polite" className="flex flex-col gap-3.5">
        {pick && (
          <>
            <P className={ok ? "text-ok" : "text-bad"}>
              <b>{ok ? "Đúng rồi." : "Chưa đúng."}</b> <Mixed>{q.explain}</Mixed>
            </P>
            <div>
              <Btn
                onClick={() => {
                  setPick(undefined);
                  setI(i + 1);
                }}
              >
                {i + 1 < questions.length ? "Câu tiếp" : "Xem kết quả"}
              </Btn>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
