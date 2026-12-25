import type { QuizQ } from "@/components/practice/QuizRun";
import type { GrammarStructure } from "@/types/grammar";

type Ex = { sentence: string; translation?: string; explanation?: string | null; isNegativeExample?: boolean; question?: string; options?: string[]; correctAnswerIndex?: number };
export const examplesOf = (s: GrammarStructure) => ((s.examplesJson?.length ? s.examplesJson : s.examples) ?? []) as unknown as Ex[];

const mix = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const opts = (right: string, wrong: string[]) => {
  const list = mix([right, ...mix([...new Set(wrong.filter((w) => w && w !== right))]).slice(0, 3)]);
  return { options: list.map((text, i) => ({ key: String(i), text })), correct: String(list.indexOf(right)) };
};

/**
 * Tạo câu hỏi từ chính nội dung bài ngữ pháp: câu soạn sẵn có đáp án, câu đúng và câu sai do người soạn đánh dấu,
 * nhận ra công thức, chọn câu khớp nghĩa. Không tự bịa câu mới.
 */
export function buildGrammarQuiz(structures: GrammarStructure[], pool: GrammarStructure[], limit = 10): (QuizQ & { structureId: string })[] {
  const out: (QuizQ & { structureId: string })[] = [];
  const every = [...structures, ...pool.filter((p) => !structures.some((s) => s.id === p.id))];
  const formulas = every.map((s) => s.formula);
  const sentences = every.flatMap((s) => examplesOf(s).filter((e) => !e.isNegativeExample).map((e) => e.sentence));
  for (const s of structures) {
    const exs = examplesOf(s);
    const bad = exs.filter((e) => e.isNegativeExample).map((e) => e.sentence);
    exs.forEach((e, i) => {
      if (e.isNegativeExample) return;
      const base = { structureId: s.id, id: `${s.id}-${i}` };
      const note = e.explanation || (s.commonMistakes ? `Nhớ: ${s.commonMistakes}` : `${s.formula}: ${s.meaningVi}`);
      if (e.options && e.options.length > 1 && e.correctAnswerIndex != null) {
        out.push({ ...base, title: "Chọn dạng đúng", question: e.question || e.sentence, options: e.options.map((text, k) => ({ key: String(k), text })), correct: String(e.correctAnswerIndex), explain: e.explanation || e.translation });
        return;
      }
      if (bad.length) out.push({ ...base, id: `${base.id}-b`, title: "Câu nào đúng ngữ pháp?", question: e.translation || s.meaningVi, ...opts(e.sentence, bad), explain: note });
      const f = opts(s.formula, formulas);
      if (f.options.length > 1) out.push({ ...base, id: `${base.id}-f`, title: "Câu này dùng công thức nào?", question: e.sentence, ...f, explain: `${s.title}: ${s.meaningVi}` });
      const m = opts(e.sentence, sentences);
      if (e.translation && m.options.length > 2) out.push({ ...base, id: `${base.id}-m`, title: "Chọn câu khớp nghĩa", question: e.translation, ...m, explain: s.formula });
    });
  }
  return mix(out).slice(0, limit);
}
