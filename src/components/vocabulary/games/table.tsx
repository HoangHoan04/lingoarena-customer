import { hasHan } from "@/lib/lang";
import type { VocabWord } from "@/types/vocabulary";
import type { ComponentType } from "react";
import { ListenChoose, ListenType, SayIt } from "./audio";
import { MatchingPairs, MemoryMatch, SwipeCards } from "./cards";
import type { Level } from "./engine";
import { Crossword, KeyCross, LADDER_COUNT, WordLadder, WordSearch } from "./grids";
import { Hangman, MissingLetters, Scramble } from "./letters";
import { FillSentence, FourChoices, TrueFalse, blankAt } from "./quiz";
import { BuildSentence, CHAIN_TURNS, SpeedRound, WordChain, canBuild } from "./speed";

type Fit = (w: VocabWord) => boolean;
export type GameSetup = {
  View: ComponentType;
  /** Từ nào chơi được trò này. */
  fit: Fit;
  /** Số từ hợp ít nhất phải có. Thiếu thì lấy thêm từ bộ có sẵn. */
  min: number;
  /** Số từ của một ván. */
  round: (l: Level) => number;
  /** Ghi ở màn chờ thay cho số từ. */
  size?: (l: Level) => string;
  /** Trò dựa trên chữ cái nên chỉ dùng từ tiếng Anh. */
  english?: boolean;
  /** Trò có sẵn từ, không dùng bộ thẻ. */
  own?: boolean;
  levels: Record<Level, string>;
};

const letters =
  (lo: number, hi: number): Fit =>
  (w) =>
    new RegExp(`^[a-z]{${lo},${hi}}$`, "i").test(w.headword.trim()) && !!w.meaningVi;
const any: Fit = (w) => !!w.headword?.trim() && !!w.meaningVi?.trim();
const ten = () => 10;

export const SETUP: Record<string, GameSetup> = {
  hangman: {
    View: Hangman,
    fit: (w) => /^[a-z][a-z' -]{1,14}[a-z]$/i.test(w.headword.trim()) && !!w.meaningVi,
    min: 4,
    round: ten,
    english: true,
    levels: { easy: "Cho sẵn chữ đầu, có gợi ý.", normal: "Có gợi ý, mỗi lần trừ 20 điểm.", hard: "Không có gợi ý." },
  },
  "word-scramble": { View: Scramble, fit: letters(3, 10), min: 4, round: ten, english: true, levels: { easy: "Cho sẵn chữ đầu.", normal: "Tự xếp tất cả các chữ.", hard: "Có thêm hai chữ thừa." } },
  "missing-letter": { View: MissingLetters, fit: letters(3, 12), min: 4, round: ten, english: true, levels: { easy: "Khuyết một chữ.", normal: "Khuyết hai chữ.", hard: "Khuyết ba chữ." } },
  "word-search": {
    View: WordSearch,
    fit: letters(3, 8),
    min: 8,
    round: (l) => (l === "hard" ? 8 : 6),
    english: true,
    levels: { easy: "Từ nằm ngang và dọc.", normal: "Có thêm từ nằm chéo.", hard: "Mọi hướng, chỉ cho nghĩa." },
  },
  "crossword-vertical": { View: KeyCross, fit: letters(3, 9), min: 16, round: ten, size: (l) => ({ easy: "4 hàng", normal: "4 đến 5 hàng", hard: "5 đến 7 hàng" })[l], english: true, levels: { easy: "Từ khóa 4 chữ.", normal: "Từ khóa 4 đến 5 chữ.", hard: "Từ khóa dài hơn." } },
  "crossword-classic": { View: Crossword, fit: letters(3, 8), min: 16, round: ten, size: (l) => `${{ easy: 4, normal: 5, hard: 7 }[l]} từ`, english: true, levels: { easy: "4 từ cắt nhau.", normal: "5 từ cắt nhau.", hard: "7 từ cắt nhau." } },
  "word-ladder": { View: WordLadder, fit: letters(3, 4), min: 0, round: () => 0, size: () => `${LADDER_COUNT} thang`, english: true, own: true, levels: { easy: "Mỗi thang 2 đến 3 bước.", normal: "Mỗi thang 3 đến 4 bước.", hard: "Mỗi thang 5 đến 6 bước, không có gợi ý." } },
  "memory-match": { View: MemoryMatch, fit: any, min: 8, round: (l) => (l === "hard" ? 8 : 6), levels: { easy: "Được xem trước các thẻ.", normal: "12 thẻ úp.", hard: "16 thẻ úp." } },
  "matching-pairs": { View: MatchingPairs, fit: any, min: 8, round: (l) => ({ easy: 8, normal: 10, hard: 12 })[l], levels: { easy: "4 cặp một lúc.", normal: "5 cặp một lúc.", hard: "6 cặp một lúc." } },
  "flashcard-swipe": { View: SwipeCards, fit: any, min: 5, round: (l) => ({ easy: 5, normal: 10, hard: 20 })[l], levels: { easy: "5 thẻ.", normal: "10 thẻ.", hard: "20 thẻ." } },
  "multiple-choice": { View: FourChoices, fit: any, min: 6, round: ten, levels: { easy: "Ba đáp án.", normal: "Bốn đáp án.", hard: "Hỏi ngược từ nghĩa sang từ." } },
  "fill-blank": { View: FillSentence, fit: (w) => any(w) && !!blankAt(w), min: 6, round: ten, levels: { easy: "Hai đáp án, có bản dịch.", normal: "Bốn đáp án, có bản dịch.", hard: "Không có bản dịch." } },
  "true-false": { View: TrueFalse, fit: any, min: 6, round: ten, levels: { easy: "Không tính giờ.", normal: "8 giây mỗi câu.", hard: "3 giây mỗi câu." } },
  "listen-type": { View: ListenType, fit: any, min: 4, round: ten, levels: { easy: "Cho sẵn nghĩa, có nghe chậm.", normal: "Có nghe chậm.", hard: "Không có nghe chậm." } },
  "listen-choose": { View: ListenChoose, fit: any, min: 8, round: ten, levels: { easy: "Các từ khác nhau rõ.", normal: "Các từ dễ nhầm.", hard: "Sáu từ dễ nhầm." } },
  pronunciation: { View: SayIt, fit: any, min: 4, round: ten, levels: { easy: "Đạt từ 60 điểm.", normal: "Đạt từ 75 điểm.", hard: "Đạt từ 90 điểm, không hiện nghĩa." } },
  "speed-round": { View: SpeedRound, fit: any, min: 8, round: ten, size: () => "Không giới hạn", levels: { easy: "Hai đáp án, sai không bị trừ giờ.", normal: "Hai đáp án, sai trừ 3 giây.", hard: "Bốn đáp án, hỏi cả hai chiều." } },
  "sentence-builder": { View: BuildSentence, fit: canBuild, min: 4, round: (l) => ({ easy: 6, normal: 8, hard: 10 })[l], size: (l) => `${{ easy: 6, normal: 8, hard: 10 }[l]} câu`, english: true, levels: { easy: "Không có khối thừa.", normal: "Có hai khối thừa.", hard: "Có bốn khối thừa." } },
  "word-chain": { View: WordChain, fit: letters(2, 12), min: 0, round: () => 0, size: () => `${CHAIN_TURNS} lượt`, english: true, levels: { easy: "25 giây mỗi lượt.", normal: "15 giây mỗi lượt.", hard: "10 giây mỗi lượt." } },
};

/** Lọc từ chơi được, thiếu thì thêm từ của bộ có sẵn. */
export function poolFor(s: GameSetup, words: VocabWord[], starter: VocabWord[]) {
  const seen = new Set<string>();
  const own = words.filter((w) => {
    const k = w.headword?.trim().toLowerCase();
    if (!k || seen.has(k) || !s.fit(w)) return false;
    seen.add(k);
    return true;
  });
  if (own.length >= s.min) return { pool: own, own: own.length, added: 0 };
  const zh = own.length > 0 && own.every((w) => hasHan(w.headword));
  const more = starter.filter((w) => s.fit(w) && !seen.has(w.headword.toLowerCase()) && hasHan(w.headword) === zh);
  // Bộ quá ít từ thì thêm cho đủ một ván
  const add = more.slice(0, Math.max(s.min, 12) - own.length);
  return { pool: [...own, ...add], own: own.length, added: add.length };
}
