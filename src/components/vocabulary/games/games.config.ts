import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import {
  AlignLeft,
  ArrowRightLeft,
  Award,
  BookOpen,
  BrainCircuit,
  Crosshair,
  Flame,
  Gamepad2,
  Grid3X3,
  Headphones,
  HelpCircle,
  Layers,
  Layers3,
  Link2,
  Mic,
  Music2,
  Puzzle,
  Radio,
  Shuffle,
  Sparkles,
  Swords,
  Timer,
  Type,
  Volume2,
  Zap,
} from "lucide-react";
import type { ElementType } from "react";

export type GameCategory =
  | "guess-letters"
  | "crossword-grid"
  | "cards-matching"
  | "quiz-cloze"
  | "audio-pronunciation"
  | "speed-battle"
  | "sentence-context";

export type GameDifficulty = "Dễ" | "Trung bình" | "Thử thách";

export interface GameDefinition {
  id: string;
  name: string;
  nameVi: string;
  category: GameCategory;
  categoryNameVi: string;
  description: string;
  instructions: string;
  difficulty: GameDifficulty;
  skills: string[];
  icon: ElementType;
  gradient: string;
  badgeColor: string;
  accentColor: string;
  minWords: number;
}

export interface GameProps {
  deck: VocabDeck;
  words: VocabWord[];
  onFinish?: (stats: { score: number; accuracy: number; total: number }) => void;
  onRestart?: () => void;
}

export const GAME_CATEGORIES: {
  id: GameCategory | "all";
  name: string;
  description: string;
}[] = [
  {
    id: "all",
    name: "Tất cả",
    description: "Khám phá toàn bộ các trò chơi từ vựng đa dạng",
  },
  {
    id: "guess-letters",
    name: "Đoán từ & Chữ cái",
    description: "Rèn luyện trí nhớ từng ký tự và tư duy phân tích mặt chữ",
  },
  {
    id: "crossword-grid",
    name: "Ô chữ & Dạng lưới",
    description: "Giải đố tư duy không gian và suy luận nghĩa đan xen",
  },
  {
    id: "cards-matching",
    name: "Thẻ bài & Ghép cặp",
    description: "Luyện phản xạ ghép từ - nghĩa và ghi nhớ vị trí",
  },
  {
    id: "quiz-cloze",
    name: "Trắc nghiệm & Điền từ",
    description: "Kiểm tra ngữ nghĩa và khả năng áp dụng từ vào ngữ cảnh",
  },
  {
    id: "audio-pronunciation",
    name: "Nghe & Phát âm",
    description: "Luyện nhận diện âm bản ngữ và thử thách giọng đọc AI",
  },
  {
    id: "speed-battle",
    name: "Tốc độ phản xạ",
    description: "Chinh phục đồng hồ đếm ngược và tư duy phản xạ siêu tốc",
  },
  {
    id: "sentence-context",
    name: "Câu & Liên tưởng",
    description: "Vận dụng từ vựng vào ngữ pháp thực tế và mạng lưới ngữ nghĩa",
  },
];

export const VOCAB_GAMES: GameDefinition[] = [
  // 1. Hangman
  {
    id: "hangman",
    name: "Hangman",
    nameVi: "Đoán Chữ Treo Cổ",
    category: "guess-letters",
    categoryNameVi: "Đoán từ & Chữ cái",
    description: "Đoán từng chữ cái tiếng Anh trước khi hết 6 lượt cơ hội.",
    instructions:
      "Bấm chữ cái từ bàn phím A-Z để tìm các ký tự có trong từ. Mỗi lần chọn sai sẽ làm bạn gần tới giới hạn thua cuộc!",
    difficulty: "Trung bình",
    skills: ["Chính tả", "Mặt chữ", "Gợi ý nghĩa"],
    icon: Puzzle,
    gradient: "from-rose-500 to-amber-600",
    badgeColor: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    accentColor: "text-rose-500",
    minWords: 4,
  },
  // 2. Word Scramble
  {
    id: "word-scramble",
    name: "Word Scramble",
    nameVi: "Xáo Trộn Chữ Cái",
    category: "guess-letters",
    categoryNameVi: "Đoán từ & Chữ cái",
    description: "Sắp xếp lại các chữ cái đã bị đảo lộn để tạo thành từ chuẩn.",
    instructions:
      "Nhấp vào các phím chữ cái rời theo thứ tự đúng để ghép thành từ tiếng Anh hoàn chỉnh. Có nút gợi ý khi bạn bối rối!",
    difficulty: "Dễ",
    skills: ["Anagram", "Chính tả", "Nhớ mặt chữ"],
    icon: Shuffle,
    gradient: "from-amber-500 to-orange-600",
    badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    accentColor: "text-amber-500",
    minWords: 4,
  },
  // 3. Missing Letter
  {
    id: "missing-letter",
    name: "Missing Letter",
    nameVi: "Điền Chữ Còn Thiếu",
    category: "guess-letters",
    categoryNameVi: "Đoán từ & Chữ cái",
    description: "Tìm và điền các chữ cái bị khuyết trong từ vựng.",
    instructions:
      "Quan sát từ đang bị che một số ký tự (ví dụ: A_PL_), chọn chữ cái chính xác từ khay để hoàn thiện từ nhanh nhất.",
    difficulty: "Dễ",
    skills: ["Phản xạ", "Chính tả", "Nhớ từ nhanh"],
    icon: Type,
    gradient: "from-yellow-500 to-lime-600",
    badgeColor: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
    accentColor: "text-yellow-500",
    minWords: 4,
  },
  // 4. Word Search (Hidden Word)
  {
    id: "word-search",
    name: "Hidden Word (Word Search)",
    nameVi: "Tìm Từ Ẩn Trong Ma Trận",
    category: "guess-letters",
    categoryNameVi: "Đoán từ & Chữ cái",
    description: "Dò tìm các từ vựng ẩn giấu trong bảng ma trận chữ cái ngang, dọc và chéo.",
    instructions:
      "Kéo hoặc bấm chọn ô đầu và ô cuối để đánh dấu từ vựng được giấu trong bảng chữ cái 10x10. Tìm đủ danh sách từ để chiến thắng!",
    difficulty: "Thử thách",
    skills: ["Tinh mắt", "Tập trung", "Nhận diện từ"],
    icon: Grid3X3,
    gradient: "from-emerald-500 to-teal-600",
    badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    accentColor: "text-emerald-500",
    minWords: 6,
  },
  // 5. Crossword Vertical Keyword
  {
    id: "crossword-vertical",
    name: "Crossword Từ Khóa Dọc",
    nameVi: "Ô Chữ Từ Khóa Dọc",
    category: "crossword-grid",
    categoryNameVi: "Ô chữ & Dạng lưới",
    description: "Giải các hàng ngang để mở khoá từ khoá vàng bí mật chạy dọc trung tâm.",
    instructions:
      "Dựa vào nghĩa và độ dài ký tự, giải từng từ hàng ngang. Mỗi chữ cái vàng sẽ tự động ghép thành từ khoá chủ đề chính!",
    difficulty: "Thử thách",
    skills: ["Suy luận nghĩa", "Ô chữ", "Từ khóa"],
    icon: BrainCircuit,
    gradient: "from-indigo-600 to-purple-600",
    badgeColor: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    accentColor: "text-indigo-500",
    minWords: 5,
  },
  // 6. Crossword Classic
  {
    id: "crossword-classic",
    name: "Crossword Thường",
    nameVi: "Ô Chữ Đan Xen Kinh Điển",
    category: "crossword-grid",
    categoryNameVi: "Ô chữ & Dạng lưới",
    description: "Giải lưới ô chữ giao nhau theo hàng ngang (Across) và hàng dọc (Down).",
    instructions:
      "Chọn ô số để xem gợi ý nghĩa tiếng Việt tương ứng, gõ các chữ cái tiếng Anh vào ô sao cho khớp với các giao điểm.",
    difficulty: "Thử thách",
    skills: ["Vốn từ vựng", "Giao điểm", "Tư duy"],
    icon: LayoutGridIcon(),
    gradient: "from-blue-600 to-indigo-700",
    badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    accentColor: "text-blue-500",
    minWords: 6,
  },
  // 7. Word Ladder
  {
    id: "word-ladder",
    name: "Word Ladder",
    nameVi: "Nấc Thang Biến Đổi Từ",
    category: "crossword-grid",
    categoryNameVi: "Ô chữ & Dạng lưới",
    description: "Biến đổi từ xuất phát thành từ đích, mỗi bậc thang chỉ thay đổi 1 chữ cái.",
    instructions:
      "Mỗi bước leo thang, hãy thay 1 chữ cái duy nhất để tạo thành một từ tiếng Anh có nghĩa, tiến dần tới nấc thang chiến thắng!",
    difficulty: "Trung bình",
    skills: ["Biến âm", "Gia đình từ", "Tư duy linh hoạt"],
    icon: AlignLeft,
    gradient: "from-cyan-500 to-blue-600",
    badgeColor: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
    accentColor: "text-cyan-500",
    minWords: 4,
  },
  // 8. Memory Match
  {
    id: "memory-match",
    name: "Memory Match",
    nameVi: "Lật Thẻ Tìm Cặp Úp",
    category: "cards-matching",
    categoryNameVi: "Thẻ bài & Ghép cặp",
    description: "Lật mở 2 thẻ bất kỳ để tìm đúng cặp từ tiếng Anh và định nghĩa tiếng Việt.",
    instructions:
      "Tất cả các thẻ đều úp mặt. Lật từng cặp 2 thẻ: nếu từ và nghĩa tương ứng thì thẻ sẽ giữ nguyên, nếu sai thẻ sẽ úp lại.",
    difficulty: "Dễ",
    skills: ["Trí nhớ thị giác", "Khớp từ nghĩa", "Tập trung"],
    icon: Layers,
    gradient: "from-pink-500 to-rose-600",
    badgeColor: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",
    accentColor: "text-pink-500",
    minWords: 6,
  },
  // 9. Matching Pairs
  {
    id: "matching-pairs",
    name: "Matching Pairs",
    nameVi: "Nối Nghĩa Tốc Độ Cao",
    category: "cards-matching",
    categoryNameVi: "Thẻ bài & Ghép cặp",
    description: "Hai cột từ và nghĩa hiển thị sẵn, nhấp nối nhanh các cặp tương ứng.",
    instructions:
      "Chạm một từ ở cột tiếng Anh và chạm nghĩa tương ứng ở cột tiếng Việt để nối cặp. Tích lũy chuỗi combo để nhân điểm số!",
    difficulty: "Dễ",
    skills: ["Phản xạ nhanh", "Nhớ nghĩa", "Chuỗi combo"],
    icon: ArrowRightLeft,
    gradient: "from-emerald-500 to-green-600",
    badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    accentColor: "text-emerald-500",
    minWords: 5,
  },
  // 10. Flashcard Swipe
  {
    id: "flashcard-swipe",
    name: "Flashcard Swipe",
    nameVi: "Quẹt Thẻ SRS Tinder-Style",
    category: "cards-matching",
    categoryNameVi: "Thẻ bài & Ghép cặp",
    description: "Vuốt phải nếu đã thuộc từ, vuốt trái nếu cần ôn lại theo chuẩn SRS.",
    instructions:
      "Chạm vào thẻ để lật xem phát âm, ví dụ và nghĩa. Vuốt thẻ sang phải (hoặc bấm Nhớ) để đánh dấu thuộc, vuốt sang trái nếu quên.",
    difficulty: "Dễ",
    skills: ["SRS SuperMemo", "Luyện tự đánh giá", "Tốc độ ôn"],
    icon: Layers3,
    gradient: "from-violet-500 to-purple-600",
    badgeColor: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    accentColor: "text-violet-500",
    minWords: 5,
  },
  // 11. Multiple Choice Quiz
  {
    id: "multiple-choice",
    name: "Multiple Choice Quiz",
    nameVi: "Trắc Nghiệm 4 Đáp Án",
    category: "quiz-cloze",
    categoryNameVi: "Trắc nghiệm & Điền từ",
    description: "Chọn đúng định nghĩa tiếng Việt từ 4 phương án cho trước.",
    instructions:
      "Đọc từ tiếng Anh kèm phiên âm IPA và nghe phát âm chuẩn. Chọn phương án dịch chính xác nhất trong 4 câu trả lời.",
    difficulty: "Dễ",
    skills: ["Đọc hiểu", "Loại suy", "Chắc ngữ nghĩa"],
    icon: HelpCircle,
    gradient: "from-purple-500 to-indigo-600",
    badgeColor: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    accentColor: "text-purple-500",
    minWords: 4,
  },
  // 12. Fill in the Blank
  {
    id: "fill-blank",
    name: "Fill in the Blank",
    nameVi: "Điền Từ Vào Câu Ngữ Cảnh",
    category: "quiz-cloze",
    categoryNameVi: "Trắc nghiệm & Điền từ",
    description: "Áp dụng từ vựng chuẩn xác vào câu ví dụ ngữ cảnh TOEIC / IELTS.",
    instructions:
      "Đọc câu ví dụ bị đục lỗ và bản dịch gợi ý. Điền từ vựng chuẩn hoặc chọn từ ngân hàng từ vựng để hoàn thành câu chuẩn ngữ pháp.",
    difficulty: "Trung bình",
    skills: ["Ngữ pháp", "Ngữ cảnh", "Collocation"],
    icon: BookOpen,
    gradient: "from-teal-500 to-emerald-600",
    badgeColor: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
    accentColor: "text-teal-500",
    minWords: 4,
  },
  // 13. True/False Quiz
  {
    id: "true-false",
    name: "True/False Quiz",
    nameVi: "Đúng Hay Sai Thần Tốc",
    category: "quiz-cloze",
    categoryNameVi: "Trắc nghiệm & Điền từ",
    description: "Nhận định cặp từ - nghĩa hiển thị là ĐÚNG hay SAI trong 5 giây đếm ngược.",
    instructions:
      "Mỗi lượt sẽ hiện một từ tiếng Anh và một nghĩa tiếng Việt. Bấm ĐÚNG nếu nghĩa chuẩn, bấm SAI nếu nghĩa đã bị hoán đổi!",
    difficulty: "Dễ",
    skills: ["Phản xạ chớp nhoáng", "Chính xác", "Không chần chừ"],
    icon: Crosshair,
    gradient: "from-amber-500 to-rose-500",
    badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    accentColor: "text-amber-500",
    minWords: 4,
  },
  // 14. Listen & Type
  {
    id: "listen-type",
    name: "Listen & Type",
    nameVi: "Chính Tả Nghe Gõ Lại",
    category: "audio-pronunciation",
    categoryNameVi: "Nghe & Phát âm",
    description: "Nghe phát âm chuẩn US/UK không nhìn chữ, gõ lại chính xác từng ký tự.",
    instructions:
      "Bấm nghe audio (hoặc bấm nút Rùa để nghe chậm 0.75x). Gõ lại từ tiếng Anh bạn nghe được và nhấn Enter để kiểm tra kết quả.",
    difficulty: "Trung bình",
    skills: ["Dictation", "Nghe âm bản ngữ", "Chính tả"],
    icon: Headphones,
    gradient: "from-blue-500 to-sky-600",
    badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    accentColor: "text-blue-500",
    minWords: 4,
  },
  // 15. Listen & Choose
  {
    id: "listen-choose",
    name: "Listen & Choose",
    nameVi: "Nghe Chọn Từ Chuẩn Âm",
    category: "audio-pronunciation",
    categoryNameVi: "Nghe & Phát âm",
    description: "Nghe âm thanh và chọn đúng từ tiếng Anh trong 4 từ có âm tương đồng.",
    instructions:
      "Hệ thống sẽ phát âm từ vựng. Chọn đúng từ được đọc trong 4 lựa chọn được thiết kế với các bẫy âm thanh dễ nhầm lẫn.",
    difficulty: "Dễ",
    skills: ["Phân biệt âm vị", "Bẫy nghe", "Nhận dạng từ"],
    icon: Volume2,
    gradient: "from-sky-500 to-indigo-600",
    badgeColor: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
    accentColor: "text-sky-500",
    minWords: 4,
  },
  // 16. Pronunciation Challenge
  {
    id: "pronunciation",
    name: "Pronunciation Challenge",
    nameVi: "Thử Thách Phát Âm AI",
    category: "audio-pronunciation",
    categoryNameVi: "Nghe & Phát âm",
    description: "Bấm ghi âm và phát âm từ vựng, hệ thống AI nhận diện và chấm điểm sao.",
    instructions:
      "Nhấn giữ hoặc bật micro, đọc to rõ ràng từ tiếng Anh. Trình nhận diện giọng nói sẽ phân tích và chấm điểm sao (1 - 3 sao)!",
    difficulty: "Thử thách",
    skills: ["Nói chuẩn IPA", "Tự tin phát âm", "Nhận diện giọng"],
    icon: Mic,
    gradient: "from-rose-500 to-pink-600",
    badgeColor: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    accentColor: "text-rose-500",
    minWords: 4,
  },
  // 17. Speed Round / Time Attack
  {
    id: "speed-round",
    name: "Speed Round / Time Attack",
    nameVi: "Đua Tốc Độ 60 Giây",
    category: "speed-battle",
    categoryNameVi: "Tốc độ & Thi đấu",
    description: "Đồng hồ 60 giây đếm ngược: trả lời đúng để cộng thêm giây và tăng điểm số nhân.",
    instructions:
      "Bạn có 60 giây khởi đầu. Mỗi câu trả lời đúng sẽ cộng thêm 2 giây và tích luỹ số nhân điểm combo x2, x3, x5. Đạt kỷ lục điểm cao nhất!",
    difficulty: "Thử thách",
    skills: ["Phản xạ tức thì", "Chịu áp lực thời gian", "Đỉnh cao tốc độ"],
    icon: Timer,
    gradient: "from-orange-500 to-red-600",
    badgeColor: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
    accentColor: "text-orange-500",
    minWords: 6,
  },
  // 18. Sentence Builder
  {
    id: "sentence-builder",
    name: "Sentence Builder",
    nameVi: "Xếp Khối Thành Câu Chuẩn",
    category: "sentence-context",
    categoryNameVi: "Câu & Liên tưởng",
    description: "Sắp xếp các mẩu từ bị xáo trộn thành câu hoàn chỉnh đúng cấu trúc ngữ pháp.",
    instructions:
      "Nhấp vào các khối từ theo đúng thứ tự câu tiếng Anh diễn đạt ý nghĩa tiếng Việt hiển thị ở trên. Có thể nhấp lại để rút từ về khay.",
    difficulty: "Trung bình",
    skills: ["Cấu trúc ngữ pháp", "Trật tự từ", "Ứng dụng câu"],
    icon: Sparkles,
    gradient: "from-emerald-600 to-cyan-600",
    badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    accentColor: "text-emerald-500",
    minWords: 4,
  },
  // 20. Word Chain / Association
  {
    id: "word-chain",
    name: "Word Chain / Association",
    nameVi: "Nối Chữ & Liên Tưởng Từ",
    category: "sentence-context",
    categoryNameVi: "Câu & Liên tưởng",
    description: "Nối từ theo chữ cái đuôi và chọn từ có mối liên kết ngữ nghĩa với từ đích.",
    instructions:
      "Tạo chuỗi mắt xích: từ tiếp theo phải bắt đầu bằng chữ cái kết thúc của từ trước hoặc thuộc cùng chủ đề ngữ nghĩa. Kéo dài chuỗi liên tiếp!",
    difficulty: "Trung bình",
    skills: ["Mạng lưới từ vựng", "Nối từ nhanh", "Liên tưởng"],
    icon: Link2,
    gradient: "from-blue-600 to-teal-600",
    badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    accentColor: "text-blue-500",
    minWords: 6,
  },
];

function LayoutGridIcon(): ElementType {
  return Grid3X3;
}

export function getGameById(id: string): GameDefinition | undefined {
  return VOCAB_GAMES.find((g) => g.id === id);
}

export function shuffleArray<T>(list: T[]): T[] {
  const cloned = [...list];
  for (let i = cloned.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
  }
  return cloned;
}
