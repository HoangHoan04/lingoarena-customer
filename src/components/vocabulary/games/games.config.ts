import type { Tone } from "@/components/kit";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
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
  minWords: number;
}

export interface GameStats {
  score: number;
  accuracy: number;
  total: number;
}

export interface GameProps {
  deck: VocabDeck;
  words: VocabWord[];
  onFinish?: (stats: GameStats) => void;
  /** Báo từng từ vừa trả lời, để màn hết ván nêu từ bỏ lỡ và chuỗi đúng. */
  onAnswer?: (word: VocabWord, ok: boolean) => void;
  onRestart?: () => void;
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
    minWords: 4,
  },
  {
    id: "word-scramble",
    name: "Xáo chữ cái",
    category: "guess-letters",
    rule: "Bấm các chữ cái theo đúng thứ tự để ghép lại thành từ.",
    icon: Shuffle,
    minWords: 4,
  },
  {
    id: "missing-letter",
    name: "Điền chữ còn thiếu",
    category: "guess-letters",
    rule: "Từ bị che vài chữ cái. Chọn đúng chữ để điền vào chỗ trống.",
    icon: SquarePen,
    minWords: 4,
  },
  {
    id: "word-search",
    name: "Tìm từ ẩn",
    category: "crossword-grid",
    rule: "Bấm ô đầu và ô cuối, hoặc kéo ngang qua, để đánh dấu từ giấu trong bảng chữ.",
    icon: Search,
    minWords: 6,
  },
  {
    id: "crossword-vertical",
    name: "Ô chữ từ khóa dọc",
    category: "crossword-grid",
    rule: "Giải từng hàng ngang theo gợi ý nghĩa để lộ ra từ khóa ở cột dọc.",
    icon: Table2,
    minWords: 5,
  },
  {
    id: "crossword-classic",
    name: "Ô chữ đan xen",
    category: "crossword-grid",
    rule: "Chọn ô số, đọc nghĩa tiếng Việt rồi gõ từ khớp với các ô giao nhau.",
    icon: Grid3x3,
    minWords: 6,
  },
  {
    id: "word-ladder",
    name: "Nấc thang từ",
    category: "crossword-grid",
    rule: "Mỗi bước đổi đúng một chữ cái để ra từ mới, cho đến khi tới từ đích.",
    icon: AlignVerticalSpaceAround,
    minWords: 4,
  },
  {
    id: "memory-match",
    name: "Lật thẻ tìm cặp",
    category: "cards-matching",
    rule: "Lật hai thẻ một lượt để tìm cặp từ và nghĩa khớp nhau.",
    icon: Copy,
    minWords: 6,
  },
  {
    id: "matching-pairs",
    name: "Nối nghĩa",
    category: "cards-matching",
    rule: "Chạm một từ, rồi chạm nghĩa của nó ở cột bên kia.",
    icon: LinkIcon,
    minWords: 5,
  },
  {
    id: "flashcard-swipe",
    name: "Quẹt thẻ",
    category: "cards-matching",
    rule: "Chạm để xem nghĩa. Quẹt phải nếu đã nhớ, quẹt trái nếu chưa.",
    icon: Layers,
    minWords: 5,
  },
  {
    id: "multiple-choice",
    name: "Bốn đáp án",
    category: "quiz-cloze",
    rule: "Đọc và nghe từ, rồi chọn nghĩa đúng trong bốn đáp án.",
    icon: ListChecks,
    minWords: 4,
  },
  {
    id: "fill-blank",
    name: "Điền vào câu",
    category: "quiz-cloze",
    rule: "Đọc câu ví dụ có bản dịch, rồi điền từ còn thiếu.",
    icon: TextCursorInput,
    minWords: 4,
  },
  {
    id: "true-false",
    name: "Đúng hay sai",
    category: "quiz-cloze",
    rule: "Mỗi lượt có một từ và một nghĩa. Trả lời nhanh xem chúng có khớp không.",
    icon: CheckCheck,
    minWords: 4,
  },
  {
    id: "listen-type",
    name: "Nghe gõ lại",
    category: "audio-pronunciation",
    rule: "Nghe từ rồi gõ lại cho đúng chính tả. Có nút nghe chậm.",
    icon: Keyboard,
    minWords: 4,
  },
  {
    id: "listen-choose",
    name: "Nghe chọn từ",
    category: "audio-pronunciation",
    rule: "Nghe từ rồi chọn đúng từ vừa đọc trong bốn từ dễ nhầm.",
    icon: Ear,
    minWords: 4,
  },
  {
    id: "pronunciation",
    name: "Thử thách phát âm",
    category: "audio-pronunciation",
    rule: "Bật micro và đọc to từ trên màn hình. Trình duyệt nghe rồi cho từ 1 đến 3 sao.",
    icon: Mic,
    minWords: 4,
  },
  {
    id: "speed-round",
    name: "Đua 60 giây",
    category: "speed-sentence",
    rule: "Bạn có 60 giây. Mỗi câu đúng cộng thêm 2 giây, đúng liên tiếp thì điểm nhân lên.",
    icon: Timer,
    minWords: 6,
  },
  {
    id: "sentence-builder",
    name: "Xếp thành câu",
    category: "speed-sentence",
    rule: "Bấm các khối từ theo đúng thứ tự để ghép thành câu có nghĩa cho sẵn.",
    icon: Blocks,
    minWords: 4,
  },
  {
    id: "word-chain",
    name: "Nối chữ",
    category: "speed-sentence",
    rule: "Từ tiếp theo bắt đầu bằng chữ cái cuối của từ trước, hoặc cùng chủ đề.",
    icon: Workflow,
    minWords: 6,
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
