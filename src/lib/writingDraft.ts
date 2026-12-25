import type { WritingTopic } from "@/types/writing";

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* trình duyệt chặn lưu trữ */
  }
};
/** Nháp và đề tự nhập nằm trên máy người học. */
export const draft = {
  get: (id: string) => read(`lingoarena_draft_${id}`) ?? "",
  set: (id: string, text: string) => write(`lingoarena_draft_${id}`, text),
  clear: (id: string) => write(`lingoarena_draft_${id}`, null),
};
export type CustomPrompt = Pick<WritingTopic, "title" | "prompt" | "minWords" | "timeLimitMin"> & { scale: string };
export const customPrompt = {
  get: (): CustomPrompt | null => JSON.parse(read("la-write-custom") ?? "null"),
  set: (p: CustomPrompt) => {
    draft.clear("custom");
    write("la-write-custom", JSON.stringify(p));
  },
};
export const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
export const SCALES = [
  { value: "IELTS_TASK2", label: "IELTS Task 2", exam: "IELTS", task: "TASK_2" },
  { value: "IELTS_TASK1", label: "IELTS Task 1", exam: "IELTS", task: "TASK_1" },
  { value: "VSTEP_TASK1", label: "VSTEP Task 1", exam: "VSTEP", task: "TASK_1" },
  { value: "VSTEP_TASK2", label: "VSTEP Task 2", exam: "VSTEP", task: "TASK_2" },
  { value: "TOEIC", label: "TOEIC Writing", exam: "TOEIC", task: "ESSAY" },
  { value: "APTIS", label: "Aptis Writing", exam: "APTIS", task: "ESSAY" },
];
