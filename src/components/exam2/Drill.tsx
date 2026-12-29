"use client";

import { Bar, Btn, Empty, ErrorState, H1, Loading, P, errorMessage } from "@/components/kit";
import { answerText, isAnswered, typeOf } from "@/components/question/AnswerInput";
import { Room, Stage } from "@/components/shell";
import { examOf, skillOf, type Exam } from "@/lib/exams";
import { assessmentService } from "@/services/assessment.service";
import { learningService } from "@/services/learning.service";
import { questionService } from "@/services/question.service";
import { examApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { UserErrorItem } from "@/types/learning";
import type { AttemptQuestion } from "@/types/assessment";
import type { GradeResult, PracticeAnswer, PublicQuestion } from "@/types/question";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ListChecks } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { StepView } from "./StepView";
import { useExamType, type Q, type Slot, type Step } from "./data";

const HOME: Record<string, [string, string]> = { WRITING: ["/writing", "Mở thư viện đề viết"], SPEAKING: ["/ai-conversation", "Nói chuyện với AI"], LISTENING: ["/listening", "Mở thư viện nghe"], READING: ["/reading", "Mở thư viện đọc"], GRAMMAR: ["/ngu-phap", "Mở ngữ pháp"] };

/** Luyện từng câu, không tính giờ, có đáp án ngay. Lấy câu từ một đề, hoặc trộn theo kỹ năng. */
export function Drill({ slug }: { slug: string }) {
  const sp = useSearchParams();
  const paper = sp.get("paper");
  const skill = (sp.get("skill") ?? "").toUpperCase();
  const e = examOf(slug);
  const { types, isPending } = useExamType(e);
  const back = e ? `/practice/${e.slug}` : "/exams";
  const q = useQuery({
    queryKey: ["drill", slug, paper, skill, types.length],
    enabled: !!paper || !isPending,
    refetchOnWindowFocus: false,
    gcTime: 0,
    queryFn: async (): Promise<PublicQuestion[]> => {
      if (paper) {
        const a = await assessmentService.bySlug(paper);
        const ids = (a.sections ?? []).flatMap((s) => s.items ?? []).map((x) => x.questionId);
        const all = await Promise.all(ids.slice(0, 60).map((x) => questionService.getOne(x).catch(() => null)));
        return all.filter((x): x is PublicQuestion => !!x && !["ESSAY", "AUDIO_RECORD"].includes(typeOf(x)));
      }
      const all = await Promise.all(
        types.map(async (type) => {
          const k = skill ? (await questionService.lookupSkills(type.id).catch(() => [])).find((x) => skillOf(`${x.code} ${x.name}`) === skill) : undefined;
          if (skill && !k) return [];
          return (await questionService.startPractice({ examTypeId: type.id, examSkillId: k?.id, limit: 20 })).items;
        }),
      );
      return all.flat().slice(0, 30);
    },
  });
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data.length)
    return (
      <Blank error={q.error} retry={q.isError ? () => void q.refetch() : undefined}>
        <Empty
          icon={ListChecks}
          title="Phần này chưa có câu luyện riêng"
          action={
            <>
              <Btn kind="sec" href={back}>
                Về trang kỳ thi
              </Btn>
              {HOME[skill] && <Btn href={HOME[skill][0]}>{HOME[skill][1]}</Btn>}
            </>
          }
        >
          Bạn luyện kỹ năng này ở mục chung trong lúc chờ câu mới.
        </Empty>
      </Blank>
    );
  return (
    <DrillRun
      key={q.dataUpdatedAt}
      questions={q.data}
      exam={e}
      title={[e?.name ?? "Luyện tập", e?.parts.find((x) => x.skill === skill)?.name].filter(Boolean).join(", ")}
      back={back}
      backLabel="Về trang kỳ thi"
      again={paper ? "Làm lại" : "Bộ câu khác"}
      onAgain={() => void q.refetch()}
    />
  );
}

const Blank = ({ error, retry, children }: { error: unknown; retry?: () => void; children: ReactNode }) => <div className="flex flex-col justify-center min-h-dvh bg-ground">{retry ? <ErrorState error={error} onRetry={retry} /> : children}</div>;

/** Luyện lại câu trong sổ lỗi sai: một câu, hoặc 10 câu sai gần nhất. */
export function ErrorDrill() {
  const id = useSearchParams().get("id");
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["error-drill", id],
    refetchOnWindowFocus: false,
    gcTime: 0,
    queryFn: async () => {
      const rows = (await learningService.errors(0, id ? 100 : 40, false)).data.filter((x) => x.questionId && (!id || x.id === id));
      const top = [...rows].sort((a, b) => b.occurrenceCount - a.occurrenceCount).slice(0, 10);
      const all = await Promise.all(top.map(async (x) => ({ x, q: await questionService.getOne(x.questionId!).catch(() => null) })));
      return all.filter((y): y is { x: UserErrorItem; q: PublicQuestion } => !!y.q);
    },
  });
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data.length)
    return (
      <Blank error={q.error} retry={q.isError ? () => void q.refetch() : undefined}>
        <Empty icon={ListChecks} title="Chưa có câu nào để luyện lại" action={<Btn href="/path/errors">Về sổ lỗi sai</Btn>} />
      </Blank>
    );
  return (
    <DrillRun
      key={q.dataUpdatedAt}
      questions={q.data.map((y) => y.q)}
      exam={examOf(q.data[0].q.examType?.code)}
      title="Luyện lại câu sai"
      back="/path/errors"
      backLabel="Về sổ lỗi sai"
      again="Luyện lại"
      onAgain={() => void q.refetch()}
      onGraded={(qid, ok) => {
        const row = q.data.find((y) => y.q.id === qid)?.x;
        if (row) void examApi.practiceError(row.id, ok).then(() => ["errors", "error-summary"].forEach((k) => void qc.invalidateQueries({ queryKey: [k] })));
      }}
    />
  );
}

type RunProps = { questions: PublicQuestion[]; exam?: Exam; title: string; back: string; backLabel: string; again: string; onAgain: () => void; onGraded?: (questionId: string, ok: boolean) => void };
function DrillRun({ questions, exam: e, title, back, backLabel, again, onAgain, onGraded }: RunProps) {
  const toast = useToastStore((s) => s.addToast);
  const steps: Step[] = useMemo(() => {
    const out: Step[] = [];
    questions.forEach((x, i) => {
      const slot: Slot = { id: x.id, no: i + 1, q: x as Q, section: 0, row: {} as AttemptQuestion };
      const last = out.at(-1);
      if (x.questionGroup && last?.group?.id === x.questionGroup.id) last.slots.push(slot);
      else out.push({ slots: [slot], section: 0, group: x.questionGroup ?? undefined });
    });
    return out;
  }, [questions]);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, PracticeAnswer>>({});
  const [results, setResults] = useState<Record<string, GradeResult | null>>({});
  const [busy, setBusy] = useState(false);
  const n = questions.length;
  const ok = Object.values(results).filter((r) => r?.isCorrect).length;
  const step = steps[at];

  if (!step)
    return (
      <Room title={title} back={back} exitIcon={ArrowLeft}>
        <Stage className="items-center justify-center text-center">
          <H1>
            Đúng {ok} trên {n} câu
          </H1>
          <P className="text-[17px]">{ok === n ? "Không sai câu nào." : "Câu sai có kèm giải thích ở từng bước, làm lại để nhớ lâu hơn."}</P>
          <div className="flex items-center flex-wrap justify-center gap-2.5">
            <Btn
              kind="sec"
              onClick={onAgain}
            >
              {again}
            </Btn>
            <Btn href={back}>{backLabel}</Btn>
          </div>
        </Stage>
      </Room>
    );
  const graded = step.slots.every((s) => s.id in results);
  const some = step.slots.some((s) => isAnswered(s.q, answers[s.id]));
  const check = async () => {
    setBusy(true);
    try {
      const r = await Promise.all(step.slots.map(async (s) => [s.id, await questionService.grade({ questionId: s.id, answerJson: answers[s.id] ?? {} })] as const));
      r.forEach(([k, g]) => onGraded?.(k, g.isCorrect === true));
      setResults((v) => ({ ...v, ...Object.fromEntries(r) }));
    } catch (x) {
      toast(errorMessage(x, "Chưa chấm được. Bạn thử lại nhé."), "error");
    } finally {
      setBusy(false);
    }
  };
  const bad = step.slots.filter((s) => results[s.id] && !results[s.id]!.isCorrect);
  return (
    <Room
      title={title}
      desc="Không tính giờ"
      back={back}
      exitIcon={ArrowLeft}
      exitLabel={backLabel}
      foot={
        <>
          <div className="min-w-0 flex-1 min-w-30 flex items-center gap-3">
            <span role="status" className="text-[15px] font-semibold">
              {graded ? (bad.length ? (step.slots.length === 1 ? `Đáp án: ${answerText({ ...bad[0].q, options: results[bad[0].id]?.options ?? bad[0].q.options }, results[bad[0].id]?.correctAnswerJson)}` : `Sai ${bad.length} trên ${step.slots.length} câu`) : "Đúng rồi") : `Câu ${step.slots[0].no} trên ${n}`}
            </span>
            <span className="hidden sm:block w-40">
              <Bar value={(at / steps.length) * 100} tone={e?.tone} />
            </span>
          </div>
          {graded ? (
            <Btn
              onClick={() => {
                setAt(at + 1);
                window.scrollTo(0, 0);
              }}
            >
              {at + 1 < steps.length ? "Câu tiếp" : "Xem kết quả"}
            </Btn>
          ) : (
            <Btn loading={busy} disabled={!some} onClick={() => void check()}>
              Kiểm tra
            </Btn>
          )}
        </>
      }
    >
      <StepView key={step.slots[0].id} step={step} c={{ answers, set: (id, a) => setAnswers((v) => ({ ...v, [id]: a })), exam: e, results: graded ? results : undefined }} />
    </Room>
  );
}
