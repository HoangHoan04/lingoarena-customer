"use client";

import { isAnswered, typeOf } from "@/components/question/AnswerInput";
import { examOf, skillOf, type Exam } from "@/lib/exams";
import { assessmentService } from "@/services/assessment.service";
import { questionService } from "@/services/question.service";
import type { AssessmentAttempt, AssessmentSection, AssessmentSummary, AttemptQuestion } from "@/types/assessment";
import type { PracticeAnswer, PublicQuestion } from "@/types/question";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export type Q = PublicQuestion & { typeCode?: string; contentJson?: Record<string, unknown> | null };
export type Slot = { id: string; no: number; q: Q; section: number; row: AttemptQuestion };
/** Một màn trong phòng thi: một câu lẻ, hoặc nhóm câu dùng chung đoạn đọc, đoạn nghe. */
export type Step = { slots: Slot[]; section: number; group?: Q["questionGroup"] };
export type Sect = { id: string; title: string; seconds: number; instructions?: string | null; skill?: string; count: number; steps: Step[] };
export type Paper = { attempt: AssessmentAttempt; info: AssessmentSummary | null; exam?: Exam; sections: Sect[]; steps: Step[]; slots: Slot[] };

type Row = AttemptQuestion & { assessmentSectionId?: string };
/** Gom mọi loại câu dùng chung ngữ liệu thành từng màn. Câu nói và viết luôn đứng riêng. */
export function toPaper(attempt: AssessmentAttempt, info: AssessmentSummary | null): Paper {
  const rows = ((attempt.attemptSections ?? []).flatMap((s) => s.attemptQuestions ?? []).length ? attempt.attemptSections!.flatMap((s) => s.attemptQuestions ?? []) : (attempt.attemptQuestions ?? [])) as Row[];
  const defs = [...(info?.sections ?? [])].filter((s) => rows.some((r) => r.assessmentSectionId === s.id)).sort((a, b) => a.sortOrder - b.sortOrder);
  const list: Partial<AssessmentSection>[] = defs.length ? defs : [{ id: "", title: attempt.assessment?.title ?? "Bài thi" }];
  const slots: Slot[] = [];
  const sections: Sect[] = list.map((d, section) => {
    const mine = rows.filter((r) => !defs.length || r.assessmentSectionId === d.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const steps: Step[] = [];
    for (const row of mine) {
      const q = row.questionSnapshotJson as Q;
      const slot: Slot = { id: row.id, no: slots.length + 1, q, section, row };
      slots.push(slot);
      const last = steps.at(-1);
      const solo = ["ESSAY", "AUDIO_RECORD"].includes(typeOf(q));
      if (q.questionGroup && !solo && last?.group?.id === q.questionGroup.id) last.slots.push(slot);
      else steps.push({ slots: [slot], section, group: q.questionGroup ?? undefined });
    }
    const def = d as AssessmentSection & { examStructure?: { code?: string; name?: string } };
    return {
      id: d.id ?? "",
      title: d.title ?? "",
      seconds: Number(d.durationSeconds) || 0,
      instructions: d.instructions,
      skill: skillOf(`${def.examSkill?.code ?? ""} ${def.examStructure?.code ?? ""} ${def.examStructure?.name ?? ""} ${d.title ?? ""}`),
      count: mine.length,
      steps,
    };
  });
  return { attempt, info, exam: examOf(info?.examType?.code || slots[0]?.q.examType?.code || attempt.assessment?.examType?.code), sections, steps: sections.flatMap((s) => s.steps), slots };
}

export const loadPaper = async (id: string, result = false) => {
  const attempt = await (result ? assessmentService.result(id).catch(() => assessmentService.attempt(id)) : assessmentService.attempt(id));
  const slug = attempt.assessment?.slug;
  const info = slug ? await assessmentService.bySlug(slug).catch(() => null) : null;
  return toPaper(attempt, info);
};
export const usePaper = (id: string, result = false) =>
  useQuery({
    queryKey: ["attempt", id, result],
    queryFn: () => loadPaper(id, result),
    refetchOnWindowFocus: false,
    refetchInterval: (q) => (result && q.state.data && pending(q.state.data).length ? 8000 : false),
    gcTime: result ? undefined : 0,
  });

const code = (v?: string | null) => (v ?? "").toUpperCase();
export const subjective = (s: Slot) => ["ESSAY", "AUDIO_RECORD"].includes(typeOf(s.q));
export const pending = (p: Paper) => (["GRADED"].includes(code(p.attempt.status)) ? [] : p.slots.filter((s) => subjective(s) && code(s.row.answer?.gradingStatus) !== "COMPLETED" && isAnswered(s.q, s.row.answer?.answerJson)));
export const isOver = (a: AssessmentAttempt) => code(a.status) !== "IN_PROGRESS";

/* ---------- Bài đang làm, giữ trên máy để mất mạng không mất bài ---------- */
export type Local = { answers: Record<string, PracticeAnswer>; flags: string[]; dirty: string[]; at: number; sect: Record<number, number>; heard: string[]; locked: number };
const key = (id: string) => `la-exam-${id}`;
export const local = {
  get: (id: string): Local | null => {
    try {
      return JSON.parse(localStorage.getItem(key(id)) ?? "null");
    } catch {
      return null;
    }
  },
  set: (id: string, v: Local) => {
    try {
      localStorage.setItem(key(id), JSON.stringify(v));
    } catch {
      /* bộ nhớ đầy: bài vẫn được gửi thẳng lên máy chủ */
    }
  },
  clear: (id: string) => localStorage.removeItem(key(id)),
};

/** Loại kỳ thi trên máy chủ. HSK có một loại cho mỗi cấp nên trả danh sách. */
export const useExamType = (e?: Exam) => {
  const q = useQuery({ queryKey: ["exam-types"], queryFn: questionService.lookupExamTypes, staleTime: 36e5 });
  const types = useMemo(() => q.data?.filter((t) => examOf(t.code) === e && e) ?? [], [q.data, e]);
  return { ...q, types, type: types[0] };
};
export const minutesText = (sec: number) => {
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ""}` : `${m} phút`;
};
export const vn = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
