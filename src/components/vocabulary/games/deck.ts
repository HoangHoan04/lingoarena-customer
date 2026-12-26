import { loadNotebook } from "@/lib/notebook";
import { deckCefrLevel } from "@/lib/vocab";
import { vocabularyService } from "@/services/vocabulary.service";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { useQuery } from "@tanstack/react-query";

/** Hai nguồn từ không phải bộ thẻ: từ đến hạn ôn và sổ tay của người học. */
export const DUE = "tu-den-han-on";
export const NOTEBOOK = "so-tay-cua-toi";
const SPECIAL: Record<string, string> = { [DUE]: "Từ đến hạn ôn", [NOTEBOOK]: "Sổ tay của tôi" };

const LAST = "lingoarena:game-deck";
const BEST = "lingoarena:game-best";

export const isOwnDeck = (slug: string) => slug in SPECIAL;

export async function loadGameDeck(slug: string): Promise<VocabDeck> {
  if (!isOwnDeck(slug)) return vocabularyService.getDeckBySlug(slug);
  const words: VocabWord[] =
    slug === DUE
      ? (await vocabularyService.myNotebook(0, 100, { dueOnly: true })).data
      : (await loadNotebook()).map((w) => ({ ...w, exampleEn: w.exampleEn || w.example || "" }));
  return { id: slug, slug, title: SPECIAL[slug], itemCount: words.length, estimatedMinutes: 0, words };
}

export const useGameDeck = (slug: string | null) =>
  useQuery({
    queryKey: ["game-deck", slug],
    queryFn: () => loadGameDeck(slug!),
    enabled: !!slug,
    // Giữ nguyên danh sách từ trong lúc chơi
    staleTime: Infinity,
    gcTime: 0,
  });

export const deckLine = (d: VocabDeck) => [`${d.itemCount || d.words?.length || 0} từ`, deckCefrLevel(d)].filter(Boolean).join(", ");

const read = <T,>(key: string, empty: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? empty;
  } catch {
    return empty;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* Trình duyệt chặn lưu trữ thì bỏ qua */
  }
};

export const lastDeck = () => read<string | null>(LAST, null);
export const rememberDeck = (slug: string) => write(LAST, slug);

/** Kỷ lục của khách chưa đăng nhập, lưu trên máy. */
export const bestScore = (gameId: string) => read<Record<string, number>>(BEST, {})[gameId] ?? 0;
export function saveBest(gameId: string, score: number) {
  const all = read<Record<string, number>>(BEST, {});
  if (score <= (all[gameId] ?? 0)) return false;
  write(BEST, { ...all, [gameId]: score });
  return true;
}
