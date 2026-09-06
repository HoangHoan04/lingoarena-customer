"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Grid3X3,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";

const GRID_SIZE = 11;

// 8 hướng giấu từ trong ma trận
const DIRECTIONS: [number, number][] = [
  [0, 1],   // Ngang: Trái -> Phải
  [0, -1],  // Ngang: Phải -> Trái
  [1, 0],   // Dọc: Trên -> Dưới
  [-1, 0],  // Dọc: Dưới -> Trên
  [1, 1],   // Chéo: Xuống -> Phải
  [1, -1],  // Chéo: Xuống -> Trái
  [-1, 1],  // Chéo: Lên -> Phải
  [-1, -1], // Chéo: Lên -> Trái
];

interface PlacedWord {
  word: string;
  wordObj: VocabWord;
  cells: { r: number; c: number }[];
  colorIndex: number;
}

interface BoardData {
  id: string;
  grid: string[][];
  placedWords: PlacedWord[];
}

// Bảng màu rực rỡ riêng biệt cho từng từ tìm thấy
const WORD_COLORS = [
  {
    solid: "bg-emerald-500 text-white dark:bg-emerald-600 shadow-emerald-500/30",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/30",
    pill: "bg-emerald-500",
  },
  {
    solid: "bg-blue-500 text-white dark:bg-blue-600 shadow-blue-500/30",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-400/30",
    pill: "bg-blue-500",
  },
  {
    solid: "bg-purple-500 text-white dark:bg-purple-600 shadow-purple-500/30",
    badge: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-400/30",
    pill: "bg-purple-500",
  },
  {
    solid: "bg-amber-500 text-amber-950 dark:bg-amber-600 dark:text-white shadow-amber-500/30",
    badge: "bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-400/30",
    pill: "bg-amber-500",
  },
  {
    solid: "bg-rose-500 text-white dark:bg-rose-600 shadow-rose-500/30",
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-400/30",
    pill: "bg-rose-500",
  },
  {
    solid: "bg-teal-500 text-white dark:bg-teal-600 shadow-teal-500/30",
    badge: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-400/30",
    pill: "bg-teal-500",
  },
  {
    solid: "bg-indigo-500 text-white dark:bg-indigo-600 shadow-indigo-500/30",
    badge: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-400/30",
    pill: "bg-indigo-500",
  },
  {
    solid: "bg-orange-500 text-white dark:bg-orange-600 shadow-orange-500/30",
    badge: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-400/30",
    pill: "bg-orange-500",
  },
  {
    solid: "bg-pink-500 text-white dark:bg-pink-600 shadow-pink-500/30",
    badge: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-400/30",
    pill: "bg-pink-500",
  },
  {
    solid: "bg-cyan-500 text-cyan-950 dark:bg-cyan-600 dark:text-white shadow-cyan-500/30",
    badge: "bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 border-cyan-400/30",
    pill: "bg-cyan-500",
  },
];

/**
 * Thuật toán sinh ma trận Word Search 100% dữ liệu thực từ danh sách bài học
 * - Ưu tiên đặt các từ dài nhất trước
 * - Hỗ trợ cả 8 hướng ngẫu nhiên
 * - Cho phép các từ giao nhau tại các chữ cái chung
 * - Lấp đầy các ô trống còn lại bằng chữ cái ngẫu nhiên
 */
function generateWordSearchBoards(words: VocabWord[], targetWordCount = 8): BoardData[] {
  if (!words || words.length < 4) return [];

  const eligible = words
    .filter(
      (w) =>
        w.headword &&
        /^[a-zA-Z]{3,8}$/.test(w.headword.trim()) &&
        (w.meaningVi || w.definitionVi || w.definitionEn),
    )
    .map((w) => ({
      ...w,
      cleanWord: w.headword.toUpperCase().trim(),
    }));

  if (eligible.length < 4) return [];

  const boards: BoardData[] = [];
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  // Thử sinh 4 ván cờ khác nhau với các seed ngẫu nhiên
  for (let seed = 0; seed < 4; seed++) {
    // Shuffle and pick targetWordCount words
    const shuffled = [...eligible].sort(() => 0.5 - Math.random());
    // Sort selected words by length descending (longest words placed first!)
    const candidateList = shuffled
      .slice(0, Math.min(targetWordCount, shuffled.length))
      .sort((a, b) => b.cleanWord.length - a.cleanWord.length);

    const newGrid: string[][] = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => ""),
    );
    const successfullyPlaced: PlacedWord[] = [];

    candidateList.forEach((wordObj, idx) => {
      const w = wordObj.cleanWord;
      let placed = false;
      let attempts = 0;

      while (!placed && attempts < 200) {
        attempts++;
        const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
        const [dr, dc] = dir;

        const startR = Math.floor(Math.random() * GRID_SIZE);
        const startC = Math.floor(Math.random() * GRID_SIZE);

        const endR = startR + dr * (w.length - 1);
        const endC = startC + dc * (w.length - 1);

        if (endR >= 0 && endR < GRID_SIZE && endC >= 0 && endC < GRID_SIZE) {
          // Check collision
          let canFit = true;
          for (let i = 0; i < w.length; i++) {
            const cellR = startR + dr * i;
            const cellC = startC + dc * i;
            const existing = newGrid[cellR][cellC];
            if (existing !== "" && existing !== w[i]) {
              canFit = false;
              break;
            }
          }

          if (canFit) {
            const cells: { r: number; c: number }[] = [];
            for (let i = 0; i < w.length; i++) {
              const cellR = startR + dr * i;
              const cellC = startC + dc * i;
              newGrid[cellR][cellC] = w[i];
              cells.push({ r: cellR, c: cellC });
            }

            successfullyPlaced.push({
              word: w,
              wordObj,
              cells,
              colorIndex: successfullyPlaced.length % WORD_COLORS.length,
            });
            placed = true;
          }
        }
      }
    });

    if (successfullyPlaced.length >= 4) {
      // Fill remaining empty cells with random letters
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!newGrid[r][c]) {
            newGrid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
          }
        }
      }

      boards.push({
        id: `wordsearch-${seed}`,
        grid: newGrid,
        placedWords: successfullyPlaced,
      });
    }
  }

  return boards;
}

export default function WordSearchGame({ words, onFinish }: GameProps) {
  const [boardIndex, setBoardIndex] = useState(0);

  // Sinh các ván câu đố từ vựng thực tế
  const boards = useMemo(() => generateWordSearchBoards(words), [words]);
  const currentBoard = useMemo(() => {
    if (boards.length === 0) return null;
    return boards[boardIndex % boards.length];
  }, [boards, boardIndex]);

  // Found Words state
  const [foundWords, setFoundWords] = useState<Set<string>>(new Set());

  // Selection state
  const [startCell, setStartCell] = useState<{ r: number; c: number } | null>(null);
  const [selectedCells, setSelectedCells] = useState<{ r: number; c: number }[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Settings & Modes
  const [showEnglishWord, setShowEnglishWord] = useState(true);
  const [hintedCell, setHintedCell] = useState<{ r: number; c: number } | null>(null);

  // Performance stats
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  // Toast / Feedback Banner
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Clear hinted cell after 5 seconds
  useEffect(() => {
    if (!hintedCell) return;
    const timer = setTimeout(() => {
      setHintedCell(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [hintedCell]);

  // Initialize Board State
  const initializeBoard = useCallback(() => {
    if (!currentBoard) return;
    setFoundWords(new Set());
    setStartCell(null);
    setSelectedCells([]);
    setIsDragging(false);
    setHintedCell(null);
    setScore(0);
    setHintsUsed(0);
    setElapsedSeconds(0);
    setIsCompleted(false);
    setFeedback(null);
    hasFinishedRef.current = false;
  }, [currentBoard]);

  useEffect(() => {
    initializeBoard();
  }, [currentBoard, initializeBoard]);

  // Timer
  useEffect(() => {
    if (isCompleted) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCompleted]);

  // Format MM:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Map from cell "r-c" to placed word that has been found
  const foundCellsMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!currentBoard) return map;
    for (const pw of currentBoard.placedWords) {
      if (foundWords.has(pw.word)) {
        for (const cell of pw.cells) {
          map.set(`${cell.r}-${cell.c}`, pw.colorIndex);
        }
      }
    }
    return map;
  }, [currentBoard, foundWords]);

  // Check if a cell is currently in the active drag/tap selection
  const selectedCellsSet = useMemo(() => {
    const set = new Set<string>();
    for (const cell of selectedCells) {
      set.add(`${cell.r}-${cell.c}`);
    }
    return set;
  }, [selectedCells]);

  // Calculate straight line of cells between start and end (constrained to 8 directions)
  const computeLineCells = useCallback(
    (from: { r: number; c: number }, to: { r: number; c: number }): { r: number; c: number }[] => {
      const dr = to.r - from.r;
      const dc = to.c - from.c;
      const steps = Math.max(Math.abs(dr), Math.abs(dc));
      if (steps === 0) return [from];

      // Only allow straight horizontal, vertical, or 45-deg diagonal
      const isHorizontal = dr === 0;
      const isVertical = dc === 0;
      const isDiagonal = Math.abs(dr) === Math.abs(dc);

      if (!isHorizontal && !isVertical && !isDiagonal) {
        return [from];
      }

      const stepR = dr === 0 ? 0 : dr / steps;
      const stepC = dc === 0 ? 0 : dc / steps;

      const line: { r: number; c: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const r = Math.round(from.r + stepR * i);
        const c = Math.round(from.c + stepC * i);
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          line.push({ r, c });
        }
      }
      return line;
    },
    [],
  );

  // Validate the selected cells against placedWords
  const validateSelection = useCallback(
    (cells: { r: number; c: number }[]) => {
      if (!currentBoard || cells.length < 2) return;

      const spelledForward = cells.map((cell) => currentBoard.grid[cell.r]?.[cell.c] || "").join("");
      const spelledBackward = spelledForward.split("").reverse().join("");

      const matched = currentBoard.placedWords.find(
        (pw) =>
          !foundWords.has(pw.word) &&
          (pw.word === spelledForward || pw.word === spelledBackward),
      );

      if (matched) {
        // MATCH FOUND!
        playSuccessSound();
        pronounceWord(matched.wordObj);

        const nextFound = new Set(foundWords).add(matched.word);
        setFoundWords(nextFound);

        const earnedScore = 30 + Math.max(0, 10 - Math.floor(elapsedSeconds / 30));
        setScore((s) => s + earnedScore);

        setFeedback({
          type: "success",
          message: `🎉 Chính xác! Đã tìm thấy "${matched.word}" (${matched.wordObj.meaningVi}) (+${earnedScore}đ)!`,
        });

        if (nextFound.size === currentBoard.placedWords.length) {
          setIsCompleted(true);
          const totalEarned = score + earnedScore + 100;
          setScore(totalEarned);
          setFeedback({
            type: "success",
            message: "🏆 Xuất sắc! Bạn đã tìm được tất cả các từ trong ma trận!",
          });

          if (onFinishRef.current && !hasFinishedRef.current) {
            hasFinishedRef.current = true;
            onFinishRef.current({
              score: totalEarned,
              accuracy: 100,
              total: currentBoard.placedWords.length,
            });
          }
        }
      } else {
        // NO MATCH -> Gentle reset, zero penalty as per user specifications!
        playErrorSound();
        setFeedback({
          type: "error",
          message: `Chưa khớp từ nào (${spelledForward}), hãy thử lại!`,
        });
      }
    },
    [currentBoard, foundWords, elapsedSeconds, score],
  );

  // POINTER DOWN: Start drag or start tap-to-select
  const handleCellPointerDown = (r: number, c: number, e: React.PointerEvent) => {
    if (isCompleted) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);

    // If already has startCell and clicked another cell (tap-to-select mode)
    if (startCell && !isDragging && (startCell.r !== r || startCell.c !== c)) {
      const line = computeLineCells(startCell, { r, c });
      if (line.length >= 2) {
        validateSelection(line);
        setStartCell(null);
        setSelectedCells([]);
        return;
      }
    }

    setStartCell({ r, c });
    setSelectedCells([{ r, c }]);
    setIsDragging(true);
  };

  // POINTER MOVE: Update straight line selection
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !startCell || !gridRef.current) return;

    // Determine cell from cursor/touch coordinates
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = el?.closest("[data-row][data-col]");
    if (!cellEl) return;

    const r = parseInt(cellEl.getAttribute("data-row") || "-1", 10);
    const c = parseInt(cellEl.getAttribute("data-col") || "-1", 10);

    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      const line = computeLineCells(startCell, { r, c });
      if (line.length > 0) {
        setSelectedCells(line);
      }
    }
  };

  // POINTER UP: Finish drag and validate
  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    if (selectedCells.length >= 2) {
      validateSelection(selectedCells);
      setStartCell(null);
      setSelectedCells([]);
    }
    // If only 1 cell selected, leave startCell active so user can tap second cell
  };

  // Hint Tool: Highlights starting cell of first unfound word (-10 pts)
  const handleUseHint = () => {
    if (!currentBoard || isCompleted) return;

    const unfound = currentBoard.placedWords.find((pw) => !foundWords.has(pw.word));
    if (!unfound) return;

    const firstCell = unfound.cells[0];
    setHintedCell(firstCell);
    setHintsUsed((h) => h + 1);
    setScore((s) => Math.max(0, s - 10));
    playSuccessSound();

    setFeedback({
      type: "info",
      message: `💡 Gợi ý: Từ "${unfound.word}" bắt đầu ở hàng ${firstCell.r + 1}, cột ${firstCell.c + 1} (-10đ)!`,
    });
  };

  if (!boards.length || !currentBoard) {
    return (
      <div className="w-full p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4 max-w-lg mx-auto shadow-xl">
        <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
          <HelpCircle className="size-8" />
        </div>
        <h3 className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100">
          Chưa đủ từ vựng để tạo Ma Trận Tìm Từ
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Trò chơi ma trận tìm từ cần bộ từ vựng phong phú (từ 4 từ trở lên, độ dài 3-8 chữ cái). Vui lòng chọn bài học có nhiều từ hơn!
        </p>
      </div>
    );
  }

  const remainingCount = currentBoard.placedWords.length - foundWords.size;

  return (
    <div
      onPointerUp={handlePointerUp}
      className="w-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden select-none"
    >
      {/* Top HUD Header */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Title & Info */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Grid3X3 className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Tìm Từ Ẩn Trong Ma Trận
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-black">
                  Đã tìm {foundWords.size}/{currentBoard.placedWords.length}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Kéo chuột hoặc vuốt ngón tay theo 8 hướng để nối chữ cái của từ vựng!
              </p>
            </div>
          </div>

          {/* Controls: Board Switch, Timer, Score */}
          <div className="flex items-center gap-3 sm:gap-4">
            {boards.length > 1 && (
              <button
                type="button"
                onClick={() => setBoardIndex((prev) => prev + 1)}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-2xs"
                title="Đổi sang ván ma trận khác"
              >
                <RotateCcw className="size-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Đổi ván</span>
              </button>
            )}

            {/* Timer */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
              <Clock className="size-3.5 text-emerald-500" />
              <span>{formatTimer(elapsedSeconds)}</span>
            </div>

            {/* Score */}
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-medium block">Điểm</span>
              <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {score}
              </span>
            </div>
          </div>
        </div>

        {/* Feedback Toast Notification Banner */}
        {feedback && (
          <div
            className={`p-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3 shadow-md animate-in fade-in slide-in-from-top-1 duration-200 ${
              feedback.type === "success"
                ? "bg-emerald-500/15 border-2 border-emerald-500/40 text-emerald-800 dark:text-emerald-200 shadow-emerald-500/10"
                : feedback.type === "error"
                  ? "bg-rose-500/15 border-2 border-rose-500/40 text-rose-800 dark:text-rose-200 animate-shake shadow-rose-500/10"
                  : "bg-blue-500/15 border-2 border-blue-500/40 text-blue-800 dark:text-blue-200 shadow-blue-500/10"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 sm:size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {feedback.type === "error" && (
                <AlertCircle className="size-4 sm:size-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              {feedback.type === "info" && (
                <Sparkles className="size-4 sm:size-5 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Play Area */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Victory Celebration Banner */}
        {isCompleted && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-800/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <Trophy className="size-8 text-amber-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300">
                Chiến Thắng! Đã Tìm Thấy Toàn Bộ {currentBoard.placedWords.length} Từ! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Bạn đã hoàn thành ma trận chữ cái trong thời gian {formatTimer(elapsedSeconds)}!
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto py-1">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Thời gian</span>
                <strong className="text-base font-black text-blue-600 font-mono">
                  {formatTimer(elapsedSeconds)}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Từ đã tìm</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {foundWords.size}/{currentBoard.placedWords.length}
                </strong>
              </div>
              <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Tổng điểm</span>
                <strong className="text-base font-black text-amber-600 font-mono">
                  {score}
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBoardIndex((prev) => prev + 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-emerald-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <span>Chơi ma trận tiếp theo</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Center: Word Search 11x11 Grid */}
          <div className="lg:col-span-8 flex flex-col items-center justify-center space-y-4 w-full">
            {/* The Grid Box Container - Responsive & Touch-friendly */}
            <div className="w-full flex justify-center p-0.5 sm:p-2">
              <div
                ref={gridRef}
                onPointerMove={handlePointerMove}
                className="w-full max-w-[520px] aspect-square grid gap-1 sm:gap-1.5 p-2.5 sm:p-3.5 rounded-3xl bg-slate-100/90 dark:bg-slate-800/80 border-2 border-slate-200/90 dark:border-slate-700/80 shadow-md select-none touch-none"
                style={{
                  gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                }}
              >
                {currentBoard.grid.map((rowArr, r) =>
                  rowArr.map((letter, c) => {
                    const cellKey = `${r}-${c}`;
                    const isSelected = selectedCellsSet.has(cellKey);
                    const colorIndex = foundCellsMap.get(cellKey);
                    const isFound = colorIndex !== undefined;
                    const isHinted = hintedCell?.r === r && hintedCell?.c === c;

                    let cellStyle = "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/60 hover:border-emerald-400";

                    if (isFound) {
                      cellStyle = `${WORD_COLORS[colorIndex].solid} font-black border-transparent scale-98`;
                    } else if (isSelected) {
                      cellStyle = "bg-emerald-600 text-white font-black border-emerald-600 ring-2 ring-emerald-400/60 scale-105 z-10 shadow-md";
                    } else if (isHinted) {
                      cellStyle = "bg-amber-100 text-amber-950 font-black border-2 border-amber-500 ring-4 ring-amber-400/80 animate-bounce scale-110 z-20 shadow-lg";
                    }

                    return (
                      <div
                        key={cellKey}
                        data-row={r}
                        data-col={c}
                        onPointerDown={(e) => handleCellPointerDown(r, c, e)}
                        className={`w-full h-full aspect-square rounded-xl sm:rounded-2xl flex items-center justify-center font-black text-xs sm:text-base cursor-pointer transition-all duration-150 select-none shadow-2xs ${cellStyle}`}
                      >
                        <span className="font-mono">{letter}</span>
                      </div>
                    );
                  }),
                )}
              </div>
            </div>

            {/* Grid Helper Tools Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 w-full">
              <button
                type="button"
                onClick={handleUseHint}
                disabled={remainingCount === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                title="Chớp sáng ô chữ cái đầu tiên của 1 từ (-10đ)"
              >
                <Lightbulb className="size-3.5 text-amber-500" />
                <span>Gợi ý 1 từ (-10đ)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEnglishWord((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer"
                title="Ẩn/hiện từ tiếng Anh để thử thách khả năng suy luận theo nghĩa"
              >
                {showEnglishWord ? (
                  <>
                    <EyeOff className="size-3.5 text-slate-500" />
                    <span>Chế độ thử thách (Ẩn từ)</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5 text-emerald-500" />
                    <span>Hiện từ tiếng Anh</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={initializeBoard}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer"
                title="Làm lại ma trận này từ đầu"
              >
                <RotateCcw className="size-3.5" />
                <span>Đặt lại</span>
              </button>
            </div>
          </div>

          {/* Right: Words Checklist Sidebar */}
          <div className="lg:col-span-4 space-y-3 w-full">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>Từ cần tìm ({currentBoard.placedWords.length})</span>
              </h4>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                Còn {remainingCount} từ
              </span>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {currentBoard.placedWords.map((pw) => {
                const isFound = foundWords.has(pw.word);
                const colorObj = WORD_COLORS[pw.colorIndex];

                return (
                  <div
                    key={pw.word}
                    className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                      isFound
                        ? "border-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 shadow-2xs"
                        : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Color indicator pill */}
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 transition-all ${
                          isFound ? colorObj.pill : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      />

                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-black text-sm tracking-wider font-mono ${
                              isFound ? "line-through text-emerald-700 dark:text-emerald-400" : ""
                            }`}
                          >
                            {showEnglishWord || isFound ? pw.word : "• • • • •"}
                          </span>
                          <span className="text-[9px] uppercase font-bold text-slate-400 px-1 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800">
                            {pw.word.length} chữ
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {pw.wordObj.meaningVi}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isFound && <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />}
                      <VocabAudioButton word={pw.wordObj} compact />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
