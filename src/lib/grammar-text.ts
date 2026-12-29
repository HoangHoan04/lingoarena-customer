import type { GrammarTopic } from "@/types/grammar";

export const plain = (h?: string | null) =>
  (h ?? "")
    .replace(/<\/(p|li|div|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();

const end = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Câu trả lời mở đầu bài: phần mô tả do người soạn viết, chưa có thì ghép từ cấu trúc đầu tiên. */
export function topicAnswer(t: Pick<GrammarTopic, "title" | "description" | "structures">): string {
  const d = plain(t.description);
  if (d) return d;
  const s = t.structures?.[0];
  if (!s) return `${t.title}: bài ngữ pháp trên LingoArena.`;
  return [`${t.title}: ${end(plain(s.meaningVi))}`, s.formula && `Công thức: ${end(plain(s.formula))}`, plain(s.usageContent)].filter(Boolean).join(" ");
}
