import type { VocabWord } from "@/types/vocabulary";
import type { WordPageData } from "./public-data";
import { stressOf } from "./pronounce";
import { buildClozeSentence, slashIpa } from "./vocab";
import { posVi } from "./pos";

const ORD = ["", "nhất", "hai", "ba", "tư", "năm", "sáu"];
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const bare = (s: string) => s.trim().replace(/[.;,\s]+$/, "");
const low = (s: string) => (/^\p{Lu}{2}/u.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
export const ipaOf = (w: VocabWord) => slashIpa(w.ipaUk || w.ipaUs);
export const ordinal = (n: number) => ORD[n] ?? String(n);

/** Câu trả lời mở đầu trang, đứng một mình vẫn đủ nghĩa: nghĩa, cách đọc, cụm hay gặp. */
export function wordAnswer({ entries }: Pick<WordPageData, "entries">): string {
  const a = entries[0];
  const name = cap(a.headword);
  const level = a.cefrLevel ? ` trình độ ${a.cefrLevel}` : "";
  const out: string[] = [];
  if (entries.length === 1) {
    const def = a.definitionVi ? `: ${low(bare(a.definitionVi))}` : "";
    out.push(`${name} là ${posVi(a.partOfSpeech) || "từ"} tiếng Anh${level}, nghĩa là “${bare(a.meaningVi)}”${def}.`);
  } else {
    out.push(`${name} là từ tiếng Anh${level}, có ${entries.length} cách dùng: ${entries.map((e) => `${posVi(e.partOfSpeech)} nghĩa là “${bare(e.meaningVi)}”`).join("; ")}.`);
  }
  const ipa = ipaOf(a);
  const stress = stressOf(a.ipaUk || a.ipaUs);
  if (ipa) out.push(`Từ này đọc là ${ipa}${stress ? `, trọng âm rơi vào âm tiết thứ ${ordinal(stress)}` : ""}.`);
  const c = entries.flatMap((e) => e.collocations ?? []).find((x) => x.collocation && x.meaningVi);
  if (c) out.push(`Cụm hay gặp: ${c.collocation} (${bare(c.meaningVi!)}).`);
  return out.join(" ");
}

const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export type MiniQ = { id: string; title: string; question: string; options: { key: string; text: string }[]; correct: string; explain: string };
/** Thứ tự đáp án cố định theo từ, để HTML máy chủ và trình duyệt giống nhau. */
const options = (right: string, wrong: string[], seed: string) =>
  [...new Set([right, ...wrong])].sort((x, y) => hash(seed + x) - hash(seed + y)).map((text) => ({ key: text, text }));

export function wordQuiz({ entries, others }: Pick<WordPageData, "entries" | "others">): MiniQ[] {
  const a = entries[0];
  if (others.length < 2) return [];
  const out: MiniQ[] = [
    { id: "nghia", title: "Chọn nghĩa đúng", question: a.headword, options: options(a.meaningVi, others.map((o) => o.meaningVi), a.headword), correct: a.meaningVi, explain: `${cap(a.headword)} nghĩa là “${bare(a.meaningVi)}”.` },
  ];
  const ex = a.examples?.at(-1);
  if (ex) {
    const z = buildClozeSentence({ ...a, exampleEn: ex.sentence });
    if (z.hasExample && !z.before.endsWith("["))
      out.push({
        id: "cau",
        title: "Từ nào hợp với chỗ trống?",
        question: `${z.before}____${z.after}`,
        options: options(a.headword, others.map((o) => o.headword), `${a.headword}2`),
        correct: a.headword,
        explain: `${ex.sentence} ${ex.translation}`,
      });
  }
  return out;
}
