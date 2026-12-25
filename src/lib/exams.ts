import type { BarTone, Tone } from "@/components/kit";
import type { QuestionLookup } from "@/types/question";
import { BadgeCheck, BriefcaseBusiness, Globe, Landmark, Languages, type LucideIcon } from "lucide-react";

export type ExamPart = { name: string; count: string; time: string; skill: "LISTENING" | "READING" | "SPEAKING" | "WRITING" | "GRAMMAR" };
export type Exam = {
  slug: string;
  code: string;
  name: string;
  tone: Tone & BarTone;
  icon: LucideIcon;
  who: string;
  score: string;
  parts: ExamPart[];
  /** Đích cho lộ trình: khoảng điểm và bước nhảy. */
  goal: { min: number; max: number; step: number; hint: string; preset: number };
};
const p = (skill: ExamPart["skill"], name: string, count: string, time: string): ExamPart => ({ skill, name, count, time });

/**
 * Cấu trúc từng kỳ thi. Quản trị nhập ở trang Loại kỳ thi thì dữ liệu đó thay cho phần dưới đây.
 * HSK theo đề mới: Hán Khảo Quốc Tế công bố 12/2025, thi chính thức từ 13/12/2026.
 */
export const EXAM_LIST: Exam[] = [
  {
    slug: "toeic",
    code: "TOEIC",
    name: "TOEIC",
    tone: "brand",
    icon: BriefcaseBusiness,
    who: "Đi làm, tốt nghiệp đại học",
    score: "990 điểm Nghe và Đọc",
    parts: [p("LISTENING", "Listening", "100 câu", "45 phút"), p("READING", "Reading", "100 câu", "75 phút"), p("SPEAKING", "Speaking", "11 câu", "Khoảng 20 phút"), p("WRITING", "Writing", "8 câu", "60 phút")],
    goal: { min: 10, max: 990, step: 5, hint: "Từ 10 đến 990", preset: 650 },
  },
  {
    slug: "ielts",
    code: "IELTS",
    name: "IELTS Academic",
    tone: "ok",
    icon: Globe,
    who: "Du học, định cư",
    score: "Band 0 đến 9",
    parts: [p("LISTENING", "Listening", "40 câu", "30 phút"), p("READING", "Reading", "40 câu", "60 phút"), p("WRITING", "Writing", "2 bài", "60 phút"), p("SPEAKING", "Speaking", "3 phần", "11 đến 14 phút")],
    goal: { min: 0, max: 9, step: 0.5, hint: "Từ 0 đến 9, bước 0,5", preset: 6.5 },
  },
  {
    slug: "vstep",
    code: "VSTEP",
    name: "VSTEP bậc 3 đến 5",
    tone: "amber",
    icon: Landmark,
    who: "Chuẩn đầu ra, công chức, giáo viên",
    score: "Bậc 3 đến 5, tương đương B1 đến C1",
    parts: [p("LISTENING", "Nghe", "35 câu", "40 phút"), p("READING", "Đọc", "40 câu", "60 phút"), p("WRITING", "Viết", "2 bài", "60 phút"), p("SPEAKING", "Nói", "3 phần", "12 phút")],
    goal: { min: 0, max: 10, step: 0.5, hint: "Từ 0 đến 10. Bậc 3 từ 4,0, bậc 4 từ 6,0, bậc 5 từ 8,5", preset: 6 },
  },
  {
    slug: "aptis",
    code: "APTIS",
    name: "Aptis ESOL General",
    tone: "violet",
    icon: BadgeCheck,
    who: "Chuẩn đầu ra, xét tuyển",
    score: "A1 đến C",
    parts: [p("GRAMMAR", "Ngữ pháp và từ vựng", "50 câu", "25 phút"), p("LISTENING", "Nghe", "25 câu", "40 phút"), p("READING", "Đọc", "5 phần", "35 phút"), p("WRITING", "Viết", "4 phần", "50 phút"), p("SPEAKING", "Nói", "4 phần", "12 phút")],
    goal: { min: 0, max: 200, step: 1, hint: "Tổng bốn kỹ năng, từ 0 đến 200", preset: 130 },
  },
  {
    slug: "hsk",
    code: "HSK",
    name: "HSK 1 đến 6",
    tone: "plum",
    icon: Languages,
    who: "Du học Trung Quốc, đi làm",
    score: "Đề mới từ 13/12/2026. HSK 1 đạt từ 120 trên 200, HSK 2 đến 4 đạt từ 180 trên 300",
    parts: [p("LISTENING", "Nghe", "20 đến 40 câu", "12 đến 30 phút"), p("READING", "Đọc", "20 đến 40 câu", "20 đến 40 phút"), p("WRITING", "Viết", "Từ HSK 2", "10 đến 45 phút")],
    goal: { min: 0, max: 300, step: 5, hint: "HSK 1 tối đa 200, các cấp khác tối đa 300", preset: 180 },
  },
];

/** Đề HSK mới, theo từng cấp. */
export const HSK_LEVELS = [
  ["HSK 1", "20 câu, 12 phút", "20 câu, 20 phút", "Không có", "120 trên 200"],
  ["HSK 2", "25 câu, 17 phút", "25 câu, 25 phút", "10 câu, 10 phút", "180 trên 300"],
  ["HSK 3", "30 câu, 23 phút", "30 câu, 30 phút", "10 câu, 20 phút", "180 trên 300"],
  ["HSK 4", "32 câu, 20 phút", "32 câu, 30 phút", "6 câu, 25 phút", "180 trên 300"],
  ["HSK 5", "35 câu, 25 phút", "35 câu, 35 phút", "2 câu, 40 phút", "Chưa công bố"],
  ["HSK 6", "40 câu, 30 phút", "40 câu, 40 phút", "2 câu, 45 phút", "Chưa công bố"],
];

export const examOf = (v?: string | null) => {
  const k = (v ?? "").toUpperCase();
  return EXAM_LIST.find((e) => k === e.code || k.startsWith(e.code) || k === e.slug.toUpperCase());
};

const SKILL: [RegExp, ExamPart["skill"]][] = [
  [/listen|nghe/i, "LISTENING"],
  [/read|đọc/i, "READING"],
  [/speak|nói/i, "SPEAKING"],
  [/writ|viết/i, "WRITING"],
  [/gram|vocab|ngữ pháp|từ vựng/i, "GRAMMAR"],
];
export const skillOf = (v?: string | null) => SKILL.find(([r]) => r.test(v ?? ""))?.[1];

/** Các phần thi do quản trị nhập; chưa nhập thì dùng cấu trúc chung ở trên. */
export function partsOf(e: Exam, type?: QuestionLookup | null): ExamPart[] {
  const raw = type?.hubContentJson?.sections;
  if (!Array.isArray(raw) || !raw.length) return e.parts;
  return raw.map((r: Record<string, unknown>) => ({
    name: String(r.name ?? r.title ?? r.nameEn ?? ""),
    count: Number(r.totalQuestions) ? `${r.totalQuestions} câu` : Number(r.partsCount) ? `${r.partsCount} phần` : "",
    time: Number(r.durationMinutes) ? `${r.durationMinutes} phút` : "",
    skill: skillOf(`${r.key ?? ""} ${r.code ?? ""} ${r.name ?? ""} ${r.nameEn ?? ""}`) ?? "GRAMMAR",
  }));
}
