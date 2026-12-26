import { reviewApi } from "@/services/v2";
import { vocabularyService } from "@/services/vocabulary.service";
import type { NotebookWord } from "@/types/vocabulary";

/**
 * Sổ tay gồm từ lưu từ điển và từ người học tự thêm.
 * Danh sách đầy đủ chỉ có nghĩa và ghi chú, nên ghép thêm phiên âm, tiếng đọc và ví dụ của từ trong từ điển.
 */
export async function loadNotebook(keyword?: string): Promise<NotebookWord[]> {
  const [all, rich] = await Promise.all([
    reviewApi.notebook(keyword),
    vocabularyService.myNotebook(0, 100, keyword ? { keyword } : {}).catch(() => ({ data: [] as NotebookWord[] })),
  ]);
  const known = new Map(rich.data.map((w) => [w.id, w]));
  return all.map((r) => ({
    ...(known.get(r.id) ?? ({ id: r.id, headword: r.word, ipaUs: r.reading ?? undefined } as NotebookWord)),
    meaningVi: r.meaningVi,
    noteText: r.note,
    custom: r.custom,
    example: r.example,
    nextReviewAt: r.due,
  }));
}
