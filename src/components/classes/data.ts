"use client";

import type { Tone } from "@/components/kit";
import { classApi } from "@/services/v2";
import type { ClassAssignment } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";

export const useClass = (id: string) => useQuery({ queryKey: ["class", id], queryFn: () => classApi.detail(id) });
export const KIND: Record<string, string> = { learn_unit: "Đơn vị trong đường học", assessment: "Đề thi", writing: "Bài viết", speaking: "Bài nói", custom_task: "Bài tập" };
export const kindOf = (t: string) => KIND[t] ?? "Bài tập";
const two = (n: number) => String(n).padStart(2, "0");
export const dayOf = (t?: string | null) => {
  if (!t) return "";
  const d = new Date(t);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}`;
};
export const dayTime = (t?: string | null) => (t ? `${dayOf(t)}, ${two(new Date(t).getHours())}:${two(new Date(t).getMinutes())}` : "");
export const num = (n: number | string | null | undefined) => Number(n ?? 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export const pc = (r: number | null | undefined) => (r == null ? "Chưa có" : `${Math.round(r * 100)}%`);

/** Bài đã giao đang ở đâu: nhãn, màu và việc người học làm tiếp. */
export function stateOf(a: ClassAssignment): { label: string; tone: Tone; open: boolean; note: string } {
  const s = a.mySubmission;
  if (s?.status === "graded") return { label: "Đã chấm", tone: "ok", open: false, note: s.score != null ? `${num(s.score)} trên ${num(a.maxScore)}` : "Đã hoàn thành" };
  if (s) return { label: "Chờ chấm", tone: "mute", open: false, note: `${s.status === "late" ? "Nộp trễ" : "Đã nộp"} ${dayOf(s.submittedAt)}` };
  const left = +new Date(a.dueAt) - Date.now();
  if (left < 0) return { label: "Quá hạn", tone: "bad", open: a.allowLate !== false, note: a.allowLate === false ? "Không nhận bài trễ" : "Chưa nộp, vẫn nộp trễ được" };
  const d = Math.floor(left / 864e5);
  const h = Math.max(1, Math.floor(left / 36e5));
  return { label: d >= 1 ? `Còn ${d} ngày` : `Còn ${h} giờ`, tone: d <= 1 ? "bad" : "gold", open: true, note: "Chưa nộp" };
}
/** Việc cần làm trước, gần hạn trước; bài đã nộp và đã chấm xếp sau. */
export const sortWork = (list: ClassAssignment[]) => [...list].sort((a, b) => Number(!stateOf(a).open) - Number(!stateOf(b).open) || (stateOf(a).open ? +new Date(a.dueAt) - +new Date(b.dueAt) : +new Date(b.dueAt) - +new Date(a.dueAt)));
