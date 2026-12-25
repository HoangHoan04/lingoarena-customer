"use client";

import type { Tone } from "@/components/kit";
import { courseApi } from "@/services/v2";
import type { LessonBlock, LessonPosition, LessonProgress, VideoCourse, VideoLesson } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, BriefcaseBusiness, Clapperboard, Headphones, Languages, Mic, PenLine, SpellCheck, type LucideIcon } from "lucide-react";

const LOOK: [RegExp, LucideIcon, Tone][] = [
  [/hsk|trung|hán/i, Languages, "plum"],
  [/nói|speaking|phát âm/i, Mic, "bad"],
  [/viết|writing/i, PenLine, "ok"],
  [/ngữ pháp|grammar/i, SpellCheck, "violet"],
  [/nghe|listening/i, Headphones, "brand"],
  [/đọc|reading|từ vựng/i, BookOpen, "violet"],
  [/phỏng vấn|công sở|công việc|business/i, BriefcaseBusiness, "amber"],
];
/** Khóa chưa có ảnh bìa thì lấy biểu tượng theo nội dung. */
export const lookOf = (title: string) => {
  const hit = LOOK.find(([re]) => re.test(title));
  return { icon: hit?.[1] ?? Clapperboard, tone: hit?.[2] ?? ("brand" as Tone) };
};
export const priceOf = (c: VideoCourse) => {
  if (c.price == null || c.price === "") return { free: false, open: true, text: "Đang mở, chưa định giá" };
  const n = Number(c.price);
  return n > 0 ? { free: false, open: false, text: `${n.toLocaleString("vi-VN")} đ` } : { free: true, open: true, text: "Miễn phí" };
};
export const levelOf = (c: VideoCourse) => [...new Set([c.levelFrom, c.levelTo].filter(Boolean))].join(" đến ");
export const lessonsOf = (c: VideoCourse) => (c.sections ?? []).flatMap((s) => s.lessons);
export const countOf = (c: VideoCourse) => c.lessonCount ?? lessonsOf(c).length;
export const learnHref = (slug: string, lessonId: string) => `/courses/${slug}/learn/${lessonId}`;

const isType = (l: VideoLesson, ...t: string[]) => (l.blockTypes ?? l.blocks?.map((b) => b.blockType) ?? []).some((x) => t.includes(x.toUpperCase()));
export const isQuizOnly = (l: VideoLesson) => isType(l, "QUIZ") && !isType(l, "VIDEO", "AUDIO", "TEXT", "MARKDOWN");
export const metaOf = (l: VideoLesson) => (isQuizOnly(l) ? "Bài tập" : l.estimatedMinutes ? `${l.estimatedMinutes} phút` : "");
export const blocksOf = (l: VideoLesson | undefined, ...t: string[]) => (l?.blocks ?? []).filter((b: LessonBlock) => t.includes(b.blockType.toUpperCase()));

/* Vị trí xem còn được giữ trên máy, để mở lại đúng chỗ kể cả khi lưu lên máy chủ bị lỗi mạng. */
const KEY = "la-course-progress";
type Local = Record<string, LessonProgress>;
const readLocal = (): Local => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Local;
  } catch {
    return {};
  }
};
const saveLocal = (p: LessonProgress) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readLocal(), [p.lessonId]: p }));
  } catch {
    /* bộ nhớ trình duyệt đầy hoặc bị chặn */
  }
};

export const useCourse = (slug: string) =>
  useQuery({
    queryKey: ["course", slug],
    queryFn: async () => {
      const c = await courseApi.bySlug(slug);
      // Máy chủ cũ chưa trả ghi danh kèm khóa
      if (c.enrollment === undefined) c.enrollment = (await courseApi.mine().catch(() => [])).find((e) => e.courseId === c.id) ?? null;
      if (c.progress === undefined && c.enrollment) {
        const local = readLocal();
        c.progress = lessonsOf(c).flatMap((l) => (local[l.id] ? [local[l.id]] : []));
      }
      return c;
    },
  });
export const progressOf = (c: VideoCourse | undefined, id: string) => c?.progress?.find((p) => p.lessonId === id);
export const isDone = (c: VideoCourse | undefined, id: string) => progressOf(c, id)?.status?.toUpperCase() === "COMPLETED";
export const nextOf = (c: VideoCourse) => {
  const all = lessonsOf(c);
  return all.find((l) => !isDone(c, l.id)) ?? all[0];
};

export function useSaveProgress(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, done, percent, position }: { id: string; done?: boolean; percent: number; position?: LessonPosition }) =>
      courseApi.progress(id, { status: done ? "COMPLETED" : "IN_PROGRESS", progressPercent: Math.round(done ? 100 : percent), lastPositionJson: position }),
    onMutate: ({ id, done, percent, position }) => {
      const row: LessonProgress = { lessonId: id, status: done ? "COMPLETED" : "IN_PROGRESS", progressPercent: done ? 100 : percent, lastPositionJson: position };
      saveLocal(row);
      qc.setQueryData<VideoCourse>(["course", slug], (c) => c && { ...c, progress: [...(c.progress ?? []).filter((p) => p.lessonId !== id), row] });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["course-mine"] }),
  });
}
