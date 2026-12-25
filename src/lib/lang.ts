import type { Course, LessonType } from "@/types/v2";
import {
  AudioLines,
  BookOpenText,
  Flag,
  Headphones,
  Mic,
  PenLine,
  Repeat2,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type CourseTone = "brand" | "plum";
export const isZh = (lang?: string | null) => !!lang && lang.toLowerCase().startsWith("zh");
export const toneOf = (course?: Pick<Course, "toLang"> | null): CourseTone => (isZh(course?.toLang) ? "plum" : "brand");
export const langName = (lang?: string | null) => (isZh(lang) ? "Tiếng Trung" : "Tiếng Anh");
export const hasHan = (s?: string | null) => !!s && /[\u3400-\u9fff]/.test(s);

export const LESSON_META: Record<LessonType, { icon: LucideIcon; label: string }> = {
  NEW: { icon: Sparkles, label: "Học mới" },
  PRACTICE: { icon: Repeat2, label: "Luyện" },
  LISTENING: { icon: Headphones, label: "Luyện nghe" },
  STORY: { icon: BookOpenText, label: "Câu chuyện" },
  SPEAKING: { icon: Mic, label: "Nói" },
  WRITING_HANZI: { icon: PenLine, label: "Viết chữ" },
  TONE: { icon: AudioLines, label: "Thanh điệu" },
  TEST: { icon: Flag, label: "Kiểm tra đơn vị" },
};
