import type { Tone } from "@/components/kit";
import {
  AlignVerticalSpaceAround,
  Blocks,
  CheckCheck,
  Copy,
  Ear,
  Grid3x3,
  Keyboard,
  Layers,
  ListChecks,
  Mic,
  Search,
  Shuffle,
  SpellCheck,
  SquarePen,
  Table2,
  TextCursorInput,
  Timer,
  Workflow,
  Link as LinkIcon,
  type LucideIcon,
} from "lucide-react";

export type GameCategory =
  | "guess-letters"
  | "crossword-grid"
  | "cards-matching"
  | "quiz-cloze"
  | "audio-pronunciation"
  | "speed-sentence";

export interface GameDefinition {
  id: string;
  name: string;
  category: GameCategory;
  /** Luật chơi gói trong một, hai câu, hiện ở màn hình chờ. */
  rule: string;
  icon: LucideIcon;
}

export const GAME_CATEGORIES: { id: GameCategory; name: string; tone: Tone }[] = [
  { id: "guess-letters", name: "Đoán từ và chữ cái", tone: "brand" },
  { id: "crossword-grid", name: "Ô chữ và dạng lưới", tone: "violet" },
  { id: "cards-matching", name: "Thẻ bài và ghép cặp", tone: "ok" },
  { id: "quiz-cloze", name: "Trắc nghiệm và điền từ", tone: "amber" },
  { id: "audio-pronunciation", name: "Nghe và phát âm", tone: "plum" },
  { id: "speed-sentence", name: "Tốc độ, câu, liên tưởng", tone: "bad" },
];

export const VOCAB_GAMES: GameDefinition[] = [
  {
    id: "hangman",
    name: "Đoán chữ",
    category: "guess-letters",
    rule: "Đoán từng chữ cái của từ. Sai 6 lần là hết lượt.",
    icon: SpellCheck,
  },
  {
    id: "word-scramble",
    name: "Xáo chữ cái",
    category: "guess-letters",
    rule: "Chạm các chữ cái theo đúng thứ tự để ghép lại thành từ.",
    icon: Shuffle,
  },
  {
    id: "missing-letter",
    name: "Điền chữ còn thiếu",
    category: "guess-letters",
    rule: "Từ bị khuyết vài chữ. Chọn đúng chữ để điền vào.",
    icon: SquarePen,
  },
  {
    id: "word-search",
    name: "Tìm từ ẩn",
    category: "crossword-grid",
    rule: "Kéo qua các chữ liền nhau, hoặc chạm chữ đầu rồi chữ cuối của từ.",
    icon: Search,
  },
  {
    id: "crossword-vertical",
    name: "Ô chữ từ khóa dọc",
    category: "crossword-grid",
    rule: "Giải từng hàng ngang theo gợi ý nghĩa để lộ ra từ khóa ở cột dọc.",
    icon: Table2,
  },
  {
    id: "crossword-classic",
    name: "Ô chữ đan xen",
    category: "crossword-grid",
    rule: "Đọc nghĩa rồi gõ từ. Các từ cắt nhau nên giải được từ này sẽ gợi ý từ kia.",
    icon: Grid3x3,
  },
  {
    id: "word-ladder",
    name: "Nấc thang từ",
    category: "crossword-grid",
    rule: "Mỗi bước đổi đúng một chữ cái để ra từ mới, cho đến khi tới từ đích.",
    icon: AlignVerticalSpaceAround,
  },
  {
    id: "memory-match",
    name: "Lật thẻ tìm cặp",
    category: "cards-matching",
    rule: "Lật hai thẻ một lượt để tìm cặp từ và nghĩa khớp nhau.",
    icon: Copy,
  },
  {
    id: "matching-pairs",
    name: "Nối nghĩa",
    category: "cards-matching",
    rule: "Chạm một từ, rồi chạm nghĩa của nó ở cột bên kia.",
    icon: LinkIcon,
  },
  {
    id: "flashcard-swipe",
    name: "Quẹt thẻ",
    category: "cards-matching",
    rule: "Chạm để xem nghĩa. Quẹt phải nếu nhớ, trái nếu quên. Từ quên được đưa vào lịch ôn.",
    icon: Layers,
  },
  {
    id: "multiple-choice",
    name: "Bốn đáp án",
    category: "quiz-cloze",
    rule: "Chọn nghĩa đúng. Đúng liên tiếp thì điểm được nhân lên.",
    icon: ListChecks,
  },
  {
    id: "fill-blank",
    name: "Điền vào câu",
    category: "quiz-cloze",
    rule: "Chọn từ hợp với câu.",
    icon: TextCursorInput,
  },
  {
    id: "true-false",
    name: "Đúng hay sai",
    category: "quiz-cloze",
    rule: "Mỗi lượt có một từ và một nghĩa. Trả lời nhanh xem chúng có khớp không.",
    icon: CheckCheck,
  },
  {
    id: "listen-type",
    name: "Nghe gõ lại",
    category: "audio-pronunciation",
    rule: "Nghe từ rồi gõ lại cho đúng chính tả. Có nút nghe chậm.",
    icon: Keyboard,
  },
  {
    id: "listen-choose",
    name: "Nghe chọn từ",
    category: "audio-pronunciation",
    rule: "Nghe rồi chọn đúng từ vừa đọc.",
    icon: Ear,
  },
  {
    id: "pronunciation",
    name: "Thử thách phát âm",
    category: "audio-pronunciation",
    rule: "Nói từ hiện ra, máy chấm ngay. Mỗi từ được thử ba lần.",
    icon: Mic,
  },
  {
    id: "speed-round",
    name: "Đua 60 giây",
    category: "speed-sentence",
    rule: "Bạn có 60 giây. Đúng cộng 2 giây, sai trừ 3 giây.",
    icon: Timer,
  },
  {
    id: "sentence-builder",
    name: "Xếp thành câu",
    category: "speed-sentence",
    rule: "Xếp các khối từ thành câu khớp với bản dịch.",
    icon: Blocks,
  },
  {
    id: "word-chain",
    name: "Nối chữ",
    category: "speed-sentence",
    rule: "Từ sau bắt đầu bằng chữ cuối của từ trước. Bạn và máy chơi lần lượt.",
    icon: Workflow,
  },
];

export const getGameById = (id: string) => VOCAB_GAMES.find((g) => g.id === id);

export const gameTone = (g: GameDefinition): Tone => GAME_CATEGORIES.find((c) => c.id === g.category)?.tone ?? "brand";

export function shuffleArray<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
