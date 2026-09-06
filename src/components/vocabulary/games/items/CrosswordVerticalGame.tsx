"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  HelpCircle,
  Key,
  Lightbulb,
  Lock,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
  Unlock,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";

const MAX_LIVES = 6;
const MAX_KEYWORD_GUESSES = 3;

interface RowData {
  rowNum: number;
  word: string;
  wordObj: VocabWord;
  keyCharIndex: number; // index in this word where the vertical keyword char is located
  keyChar: string;
}

interface VerticalBoard {
  id: string;
  keywordWord: VocabWord;
  keyword: string;
  rows: RowData[];
}

/**
 * Thuật toán sinh câu đố Ô Chữ Từ Khóa Dọc 100% dữ liệu thực từ bài học
 * - Chọn 1 từ vựng làm Từ Khóa Dọc (4 - 7 chữ cái)
 * - Với mỗi chữ cái trong từ khóa, tìm 1 từ vựng khác trong bài học có chứa chữ cái đó
 * - Đảm bảo các hàng ngang độc lập nhau và cột từ khóa được căn thẳng tắp
 */
function generateVerticalBoards(words: VocabWord[]): VerticalBoard[] {
  if (!words || words.length < 5) return [];

  const cleanWords = words
    .filter(
      (w) =>
        w.headword &&
        /^[a-zA-Z]{3,9}$/.test(w.headword.trim()) &&
        (w.meaningVi || w.definitionVi || w.definitionEn),
    )
    .map((w) => ({
      ...w,
      cleanWord: w.headword.toUpperCase().trim(),
    }));

  if (cleanWords.length < 5) return [];

  // Sort candidate keywords: prefer words of length 4 to 6 for a balanced crossword
  const candidateKeywords = cleanWords
    .filter((w) => w.cleanWord.length >= 4 && w.cleanWord.length <= 7)
    .sort((a, b) => {
      // Sort by richness of letters
      const uniqueA = new Set(a.cleanWord.split("")).size;
      const uniqueB = new Set(b.cleanWord.split("")).size;
      return uniqueB - uniqueA;
    });

  const boards: VerticalBoard[] = [];

  for (let kwIdx = 0; kwIdx < candidateKeywords.length && boards.length < 5; kwIdx++) {
    const keywordObj = candidateKeywords[kwIdx];
    const keyword = keywordObj.cleanWord;
    const remainingPool = cleanWords.filter((w) => w.id !== keywordObj.id);

    const rows: RowData[] = [];
    const usedWordIds = new Set<string>();
    let possible = true;

    for (let charIdx = 0; charIdx < keyword.length; charIdx++) {
      const neededChar = keyword[charIdx];

      // Find best matching row word containing neededChar
      const match = remainingPool.find(
        (w) => !usedWordIds.has(w.id) && w.cleanWord.includes(neededChar),
      );

      if (match) {
        usedWordIds.add(match.id);
        const charPos = match.cleanWord.indexOf(neededChar);
        rows.push({
          rowNum: charIdx + 1,
          word: match.cleanWord,
          wordObj: match,
          keyCharIndex: charPos,
          keyChar: neededChar,
        });
      } else {
        // Fallback: search pool even if used once, or fail this keyword
        const fallbackMatch = remainingPool.find((w) => w.cleanWord.includes(neededChar));
        if (fallbackMatch) {
          const charPos = fallbackMatch.cleanWord.indexOf(neededChar);
          rows.push({
            rowNum: charIdx + 1,
            word: fallbackMatch.cleanWord,
            wordObj: fallbackMatch,
            keyCharIndex: charPos,
            keyChar: neededChar,
          });
        } else {
          possible = false;
          break;
        }
      }
    }

    if (possible && rows.length === keyword.length) {
      boards.push({
        id: `vertical-board-${kwIdx}`,
        keywordWord: keywordObj,
        keyword,
        rows,
      });
    }
  }

  return boards;
}

export default function CrosswordVerticalGame({ words, onFinish }: GameProps) {
  const [boardIndex, setBoardIndex] = useState(0);

  // Sinh các ván câu đố từ vựng thực tế
  const boards = useMemo(() => generateVerticalBoards(words), [words]);
  const currentBoard = useMemo(() => {
    if (boards.length === 0) return null;
    return boards[boardIndex % boards.length];
  }, [boards, boardIndex]);

  // Game Play State
  const [userInputs, setUserInputs] = useState<string[][]>([]);
  const [solvedRowIndices, setSolvedRowIndices] = useState<Set<number>>(new Set());
  const [revealedKeyIndices, setRevealedKeyIndices] = useState<Set<number>>(new Set());
  const [activeRow, setActiveRow] = useState(0);
  const [activeCol, setActiveCol] = useState(0);
  const [wrongCells, setWrongCells] = useState<Set<string>>(new Set());

  // Performance Stats
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [keywordGuessesLeft, setKeywordGuessesLeft] = useState(MAX_KEYWORD_GUESSES);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [earlyWinBonus, setEarlyWinBonus] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Guess Keyword Modal State
  const [guessModalOpen, setGuessModalOpen] = useState(false);
  const [guessInput, setGuessInput] = useState("");
  const [guessError, setGuessError] = useState("");

  // Feedback Notification Banner
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Hidden / Direct Input Ref for smooth keyboard navigation
  const hiddenInputRef = useRef<HTMLInputElement>(null);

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
    }, 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Max key char offset to horizontally align the vertical keyword column
  const maxOffset = useMemo(() => {
    if (!currentBoard || !currentBoard.rows.length) return 0;
    return Math.max(...currentBoard.rows.map((r) => r.keyCharIndex));
  }, [currentBoard]);

  // Initialize board state
  const initializeBoard = useCallback(() => {
    if (!currentBoard) return;
    setUserInputs(currentBoard.rows.map((r) => Array.from({ length: r.word.length }, () => "")));
    setSolvedRowIndices(new Set());
    setRevealedKeyIndices(new Set());
    setActiveRow(0);
    setActiveCol(0);
    setWrongCells(new Set());
    setScore(0);
    setLives(MAX_LIVES);
    setKeywordGuessesLeft(MAX_KEYWORD_GUESSES);
    setHintsUsed(0);
    setElapsedSeconds(0);
    setEarlyWinBonus(0);
    setIsCompleted(false);
    setIsGameOver(false);
    setFeedback(null);
    setGuessModalOpen(false);
    setGuessInput("");
    setGuessError("");
    hasFinishedRef.current = false;
    setTimeout(() => hiddenInputRef.current?.focus(), 150);
  }, [currentBoard]);

  useEffect(() => {
    initializeBoard();
  }, [currentBoard, initializeBoard]);

  // Timer
  useEffect(() => {
    if (isCompleted || isGameOver) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCompleted, isGameOver]);

  // Format MM:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Check a single row
  const checkRowLetters = useCallback(
    (rowIndex: number, rowLetters: string[]) => {
      if (!currentBoard) return;
      const targetWord = currentBoard.rows[rowIndex].word;
      const spelled = rowLetters.join("");

      if (spelled.length !== targetWord.length) return;

      if (spelled === targetWord) {
        // ROW CORRECT!
        playSuccessSound();
        pronounceWord(currentBoard.rows[rowIndex].wordObj);

        // Mark row solved
        setSolvedRowIndices((prev) => new Set([...prev, rowIndex]));

        // Reveal the vertical keyword letter at this row
        setRevealedKeyIndices((prev) => new Set([...prev, rowIndex]));

        // Clear errors in this row
        setWrongCells((prev) => {
          const next = new Set(prev);
          for (let i = 0; i < targetWord.length; i++) {
            next.delete(`${rowIndex}-${i}`);
          }
          return next;
        });

        // Award points
        setScore((s) => s + 20);

        const keyChar = currentBoard.rows[rowIndex].keyChar;
        setFeedback({
          type: "success",
          message: `🎉 Chính xác hàng #${rowIndex + 1}! Đã mở ký tự '${keyChar}' của từ khóa dọc (+20 điểm)!`,
        });

        // Check if all rows are now solved
        const willAllBeSolved = currentBoard.rows.every(
          (r, idx) => idx === rowIndex || solvedRowIndices.has(idx),
        );

        if (willAllBeSolved) {
          setIsCompleted(true);
          const finalScore = score + 20 + 100;
          setScore(finalScore);
          setFeedback({
            type: "success",
            message: "🏆 Xuất sắc! Bạn đã giải trọn vẹn toàn bộ các hàng ngang và từ khóa bí ẩn!",
          });

          if (onFinishRef.current && !hasFinishedRef.current) {
            hasFinishedRef.current = true;
            onFinishRef.current({
              score: finalScore,
              accuracy: 100,
              total: currentBoard.rows.length,
            });
          }
        } else {
          // Auto advance to next unsolved row
          const nextUnsolved = currentBoard.rows.findIndex(
            (r, idx) => idx !== rowIndex && !solvedRowIndices.has(idx),
          );
          if (nextUnsolved !== -1) {
            setActiveRow(nextUnsolved);
            setActiveCol(0);
          }
        }
      } else {
        // ROW HAS ERRORS
        playErrorSound();
        const nextWrong = new Set(wrongCells);
        let errorCount = 0;
        for (let i = 0; i < targetWord.length; i++) {
          if (rowLetters[i] && rowLetters[i] !== targetWord[i]) {
            nextWrong.add(`${rowIndex}-${i}`);
            errorCount++;
          }
        }
        setWrongCells(nextWrong);
        setFeedback({
          type: "error",
          message: `❌ Hàng #${rowIndex + 1} chưa chính xác, có ${errorCount} chữ cái sai!`,
        });
      }
    },
    [currentBoard, solvedRowIndices, wrongCells, score],
  );

  // Handle typing a single character into activeRow, activeCol
  const handleInputChar = useCallback(
    (char: string) => {
      if (isCompleted || isGameOver || !currentBoard) return;
      if (solvedRowIndices.has(activeRow)) return;

      const upper = char.toUpperCase();
      const rowLen = currentBoard.rows[activeRow].word.length;

      const nextInputs = userInputs.map((rowArr, r) =>
        r === activeRow ? rowArr.map((c, col) => (col === activeCol ? upper : c)) : rowArr,
      );
      setUserInputs(nextInputs);

      // Remove wrong flag for this cell if previously flagged
      setWrongCells((prev) => {
        const next = new Set(prev);
        next.delete(`${activeRow}-${activeCol}`);
        return next;
      });

      // Check if entire row is filled
      const updatedRowLetters = nextInputs[activeRow];
      if (updatedRowLetters.every((l) => Boolean(l))) {
        checkRowLetters(activeRow, updatedRowLetters);
      }

      // Advance cursor to next cell in current row
      if (activeCol + 1 < rowLen) {
        setActiveCol(activeCol + 1);
      }
    },
    [
      isCompleted,
      isGameOver,
      currentBoard,
      solvedRowIndices,
      activeRow,
      activeCol,
      userInputs,
      checkRowLetters,
    ],
  );

  // Handle Backspace
  const handleDeleteChar = useCallback(() => {
    if (isCompleted || isGameOver || !currentBoard) return;
    if (solvedRowIndices.has(activeRow)) return;

    if (userInputs[activeRow]?.[activeCol]) {
      // Clear current cell
      const nextInputs = userInputs.map((rowArr, r) =>
        r === activeRow ? rowArr.map((c, col) => (col === activeCol ? "" : c)) : rowArr,
      );
      setUserInputs(nextInputs);
      setWrongCells((prev) => {
        const next = new Set(prev);
        next.delete(`${activeRow}-${activeCol}`);
        return next;
      });
    } else if (activeCol > 0) {
      // Move back and clear previous cell
      const prevCol = activeCol - 1;
      setActiveCol(prevCol);
      const nextInputs = userInputs.map((rowArr, r) =>
        r === activeRow ? rowArr.map((c, col) => (col === prevCol ? "" : c)) : rowArr,
      );
      setUserInputs(nextInputs);
      setWrongCells((prev) => {
        const next = new Set(prev);
        next.delete(`${activeRow}-${prevCol}`);
        return next;
      });
    }
  }, [isCompleted, isGameOver, currentBoard, solvedRowIndices, activeRow, activeCol, userInputs]);

  // Physical Keyboard Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCompleted || isGameOver || !currentBoard || guessModalOpen) return;

      const rowLen = currentBoard.rows[activeRow]?.word.length || 0;

      if (e.key === "Backspace") {
        e.preventDefault();
        handleDeleteChar();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (activeCol + 1 < rowLen) setActiveCol(activeCol + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (activeCol > 0) setActiveCol(activeCol - 1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (activeRow + 1 < currentBoard.rows.length) {
          const nextR = activeRow + 1;
          setActiveRow(nextR);
          setActiveCol(Math.min(activeCol, currentBoard.rows[nextR].word.length - 1));
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (activeRow > 0) {
          const prevR = activeRow - 1;
          setActiveRow(prevR);
          setActiveCol(Math.min(activeCol, currentBoard.rows[prevR].word.length - 1));
        }
      } else if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleInputChar(e.key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isCompleted,
    isGameOver,
    currentBoard,
    guessModalOpen,
    activeRow,
    activeCol,
    handleDeleteChar,
    handleInputChar,
  ]);

  // Click on a specific cell
  const handleCellClick = (rowIndex: number, colIndex: number) => {
    if (isGameOver) return;
    setActiveRow(rowIndex);
    setActiveCol(colIndex);
    hiddenInputRef.current?.focus();
  };

  // Hint Tool 1: Reveal Golden Column Letter for active row (-20 pts)
  const handleRevealGoldenKey = () => {
    if (!currentBoard || isCompleted || isGameOver) return;
    if (solvedRowIndices.has(activeRow)) return;

    const row = currentBoard.rows[activeRow];
    const keyChar = row.keyChar;
    const col = row.keyCharIndex;

    const nextInputs = userInputs.map((rowArr, r) =>
      r === activeRow ? rowArr.map((c, idx) => (idx === col ? keyChar : c)) : rowArr,
    );
    setUserInputs(nextInputs);
    setHintsUsed((h) => h + 1);
    playSuccessSound();

    // Reveal this key in the vertical keyword showcase too!
    setRevealedKeyIndices((prev) => new Set([...prev, activeRow]));

    setFeedback({
      type: "info",
      message: `Đã mở chữ cái cột vàng '${keyChar}' ở hàng #${activeRow + 1} (-20 điểm)`,
    });

    // Check if row is now complete
    if (nextInputs[activeRow].every((l) => Boolean(l))) {
      checkRowLetters(activeRow, nextInputs[activeRow]);
    }
  };

  // Hint Tool 2: Reveal any unrevealed letter in active row (-10 pts)
  const handleRevealLetter = () => {
    if (!currentBoard || isCompleted || isGameOver) return;
    if (solvedRowIndices.has(activeRow)) return;

    const targetWord = currentBoard.rows[activeRow].word;
    // Find first empty or wrong letter in active row
    let targetCol = -1;
    for (let c = 0; c < targetWord.length; c++) {
      if (!userInputs[activeRow]?.[c] || userInputs[activeRow][c] !== targetWord[c]) {
        targetCol = c;
        break;
      }
    }

    if (targetCol === -1) return;

    const correctLetter = targetWord[targetCol];
    const nextInputs = userInputs.map((rowArr, r) =>
      r === activeRow ? rowArr.map((c, idx) => (idx === targetCol ? correctLetter : c)) : rowArr,
    );
    setUserInputs(nextInputs);
    setHintsUsed((h) => h + 1);
    playSuccessSound();

    setFeedback({
      type: "info",
      message: `Đã mở chữ '${correctLetter}' tại ô số ${targetCol + 1} (-10 điểm)`,
    });

    if (nextInputs[activeRow].every((l) => Boolean(l))) {
      checkRowLetters(activeRow, nextInputs[activeRow]);
    } else {
      setActiveCol(Math.min(targetCol + 1, targetWord.length - 1));
    }
  };

  // Check current active row manually
  const handleCheckActiveRow = () => {
    if (!currentBoard || isCompleted || isGameOver) return;
    const rowLetters = userInputs[activeRow] || [];
    const targetWord = currentBoard.rows[activeRow].word;

    const isFull = rowLetters.every((l) => Boolean(l));
    if (!isFull) {
      setFeedback({
        type: "info",
        message: `Hàng #${activeRow + 1} vẫn còn ô trống chưa điền!`,
      });
      return;
    }

    checkRowLetters(activeRow, rowLetters);
  };

  // SUBMIT GUESS FOR VERTICAL KEYWORD (Early Win Mechanism)
  const handleConfirmGuessKeyword = () => {
    if (!currentBoard || !guessInput.trim()) return;

    const cleanGuess = guessInput.trim().toUpperCase();
    const correctKeyword = currentBoard.keyword;

    if (cleanGuess === correctKeyword) {
      // EARLY VICTORY!
      playSuccessSound();
      pronounceWord(currentBoard.keywordWord);

      // Reveal all keyword letters
      const allKeyIndices = new Set(currentBoard.rows.map((_, i) => i));
      setRevealedKeyIndices(allKeyIndices);

      // Fill in all row words completely
      setUserInputs(currentBoard.rows.map((r) => r.word.split("")));
      setSolvedRowIndices(allKeyIndices);

      // Calculate Early Victory Bonus: (number of unsolved rows) * 50 + 100 bonus pts
      const unsolvedCount = currentBoard.rows.length - solvedRowIndices.size;
      const bonus = Math.max(100, unsolvedCount * 50 + 100);
      const finalScore = score + bonus;

      setEarlyWinBonus(bonus);
      setScore(finalScore);
      setIsCompleted(true);
      setGuessModalOpen(false);

      setFeedback({
        type: "success",
        message: `🎉 XUẤT SẮC! Bạn đã đoán chính xác từ khóa bí ẩn "${correctKeyword}" sớm và nhận thêm +${bonus} điểm thưởng!`,
      });

      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        onFinishRef.current({
          score: finalScore,
          accuracy: 100,
          total: currentBoard.rows.length,
        });
      }
    } else {
      // INCORRECT GUESS
      playErrorSound();
      const nextGuessesLeft = keywordGuessesLeft - 1;
      const nextLives = lives - 1;
      setKeywordGuessesLeft(nextGuessesLeft);
      setLives(nextLives);

      setGuessError(
        `Từ "${cleanGuess}" chưa chính xác! Bạn còn ${nextGuessesLeft} lượt đoán từ khóa.`,
      );

      if (nextGuessesLeft <= 0 || nextLives <= 0) {
        setIsGameOver(true);
        setGuessModalOpen(false);
      }
    }
  };

  if (!boards.length || !currentBoard) {
    return (
      <div className="w-full p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4 max-w-lg mx-auto shadow-xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto shadow-md">
          <HelpCircle className="size-8" />
        </div>
        <h3 className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100">
          Chưa đủ từ vựng để tạo Ô Chữ Từ Khóa Dọc
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Trò chơi ô chữ từ khóa dọc yêu cầu bộ từ vựng có các từ độ dài 3-8 chữ cái và có chữ cái chung để ghép thành từ khóa dọc. Vui lòng chọn bộ bài học có nhiều từ vựng phong phú hơn!
        </p>
      </div>
    );
  }

  const activeRowData = currentBoard.rows[activeRow];
  const unsolvedRowsCount = currentBoard.rows.length - solvedRowIndices.size;
  const potentialBonus = Math.max(100, unsolvedRowsCount * 50 + 100);

  return (
    <div className="w-full space-y-6">
      {/* Top Header Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Title & Theme */}
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-amber-500 to-yellow-400 text-amber-950 flex items-center justify-center shadow-md">
                <Key className="size-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    Ô Chữ Từ Khóa Dọc
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-black">
                    {currentBoard.keyword.length} hàng ngang
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Giải các hàng ngang để mở từng ký tự cột vàng, hoặc bấm đoán từ khóa sớm!
                </p>
              </div>
            </div>

            {/* Lives, Timer, Score & Change Board */}
            <div className="flex items-center gap-3 sm:gap-4">
              {boards.length > 1 && (
                <button
                  type="button"
                  onClick={() => setBoardIndex((prev) => prev + 1)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-2xs"
                  title="Đổi sang ô chữ từ khóa khác"
                >
                  <RotateCcw className="size-3.5 text-blue-500" />
                  <span className="hidden sm:inline">Đổi ván</span>
                </button>
              )}

              {/* Lives */}
              <div className="flex items-center gap-1" title={`${lives} lượt cơ hội còn lại`}>
                {Array.from({ length: MAX_LIVES }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`size-4 sm:size-4.5 transition-all duration-200 ${
                      i < lives
                        ? "text-rose-500 fill-rose-500 scale-100"
                        : "text-slate-300 dark:text-slate-700 scale-85 opacity-40"
                    }`}
                  />
                ))}
              </div>

              {/* Timer */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
                <Clock className="size-3.5 text-blue-500" />
                <span>{formatTimer(elapsedSeconds)}</span>
              </div>

              {/* Score */}
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-medium block">Điểm</span>
                <span className="text-sm sm:text-base font-black text-amber-600 dark:text-amber-400 font-mono">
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

          {/* KHU VỰC 1: TỪ KHÓA DỌC (VERTICAL KEYWORD SHOWCASE) */}
          <div className="p-4 sm:p-5 rounded-3xl bg-linear-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border-2 border-amber-500/30 shadow-sm space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-amber-500 text-amber-950 font-black text-xs uppercase tracking-wider shadow-xs flex items-center gap-1.5">
                  <Key className="size-3.5" />
                  Từ Khóa Dọc Bí Ẩn
                </span>
                <span className="text-xs text-slate-500 font-bold hidden sm:inline">
                  (Chủ đề: {currentBoard.keywordWord.meaningVi || currentBoard.keywordWord.definitionEn})
                </span>
              </div>

              {/* Nút Đoán Từ Khóa Dọc (Early Win Button) */}
              {!isCompleted && !isGameOver && (
                <button
                  type="button"
                  onClick={() => {
                    setGuessInput("");
                    setGuessError("");
                    setGuessModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-linear-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-amber-950 font-black text-xs sm:text-sm cursor-pointer shadow-md shadow-amber-500/25 transition-all hover:scale-105 active:scale-95"
                >
                  <Unlock className="size-4" />
                  <span>Đoán từ khóa ngay</span>
                  <span className="px-1.5 py-0.2 rounded-md bg-amber-900/20 text-amber-950 text-[10px] font-mono">
                    +{potentialBonus}đ bonus
                  </span>
                </button>
              )}
            </div>

            {/* Keyword Slots Display (_ _ _ _ _) */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-2">
              {currentBoard.keyword.split("").map((char, idx) => {
                const isRevealed = revealedKeyIndices.has(idx) || isCompleted;

                return (
                  <div
                    key={`key-slot-${idx}`}
                    className={`relative w-10 h-12 sm:w-12 sm:h-14 rounded-2xl flex flex-col items-center justify-center font-black text-lg sm:text-2xl transition-all duration-300 shadow-md ${
                      isRevealed
                        ? "bg-linear-to-b from-amber-300 via-yellow-400 to-amber-500 text-amber-950 border-2 border-amber-500 ring-4 ring-amber-400/40 scale-105"
                        : "bg-white dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-400"
                    }`}
                  >
                    <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 absolute top-1">
                      #{idx + 1}
                    </span>
                    <span className="mt-1">{isRevealed ? char : "?"}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 font-semibold px-1">
              <span>
                Tiến độ: <strong className="text-amber-600 dark:text-amber-400">{revealedKeyIndices.size}/{currentBoard.keyword.length}</strong> chữ cái đã mở
              </span>
              <span>
                Còn <strong>{keywordGuessesLeft}</strong> lượt đoán từ khóa trực tiếp
              </span>
            </div>
          </div>
        </div>

        {/* Victory Banner */}
        {isCompleted && (
          <div className="m-4 sm:m-6 p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900 border-2 border-amber-400 dark:border-amber-700/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
              <Trophy className="size-8 fill-current" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-amber-900 dark:text-amber-300">
                Xuất Sắc! Giải Thành Công Từ Khóa Dọc! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Từ khóa bí mật là: <strong className="text-amber-600 text-base">{currentBoard.keyword}</strong> ({currentBoard.keywordWord.meaningVi})
              </p>
              {earlyWinBonus > 0 && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-black">
                  <Sparkles className="size-3.5" />
                  Đoán từ khóa sớm: Thưởng thêm +{earlyWinBonus} điểm!
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto py-1">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Thời gian</span>
                <strong className="text-base font-black text-blue-600 font-mono">
                  {formatTimer(elapsedSeconds)}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Hàng đã giải</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {solvedRowIndices.size}/{currentBoard.rows.length}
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
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-amber-950 font-black text-sm cursor-pointer shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <span>Chơi ô chữ tiếp theo</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Game Over Banner */}
        {isGameOver && (
          <div className="m-4 sm:m-6 p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-rose-50 to-white dark:from-rose-950/30 dark:to-slate-900 border-2 border-rose-200 dark:border-rose-900/60 text-center space-y-3 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 flex items-center justify-center mx-auto shadow-md shadow-rose-500/20">
              <Skull className="size-7" />
            </div>
            <h3 className="text-xl font-black text-rose-600 dark:text-rose-400">
              Hết Lượt Cơ Hội!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Bạn đã hết lượt kiểm tra cơ hội hoặc số lần đoán từ khóa. Hãy thử lại ô chữ này nhé!
            </p>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={initializeBoard}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-rose-500/20 transition-all hover:scale-105 active:scale-95"
              >
                Thử lại lượt mới
              </button>
            </div>
          </div>
        )}

        {/* KHU VỰC 2: CÁC HÀNG NGANG (CROSSWORD ROWS GRID) */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Active Row Clue Box */}
          {activeRowData && (
            <div className="p-4 sm:p-5 rounded-3xl bg-blue-50/80 dark:bg-slate-800/80 border-2 border-blue-200 dark:border-blue-900/60 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white font-black text-xs">
                    Gợi ý Hàng Ngang #{activeRow + 1}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">
                    ({activeRowData.word.length} chữ cái · Chữ cái cột vàng ở vị trí số {activeRowData.keyCharIndex + 1})
                  </span>
                  {solvedRowIndices.has(activeRow) && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 text-xs font-black flex items-center gap-1">
                      <CheckCircle2 className="size-3" /> Đã giải đúng
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <VocabAudioButton word={activeRowData.wordObj} compact />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <p className="text-base sm:text-xl font-black text-slate-900 dark:text-white">
                  {activeRowData.wordObj.meaningVi}
                </p>
                <span className="text-xs font-bold text-slate-400 uppercase">
                  {activeRowData.wordObj.partOfSpeech || "từ vựng"}
                </span>
              </div>

              {activeRowData.wordObj.definitionEn && (
                <p className="text-xs text-slate-500 italic">
                  &ldquo;{activeRowData.wordObj.definitionEn}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* Grid Rows Container - Horizontally scrollable if screen is small */}
          <div className="overflow-x-auto py-2 flex justify-center">
            <div className="space-y-2.5 min-w-[320px] p-1">
              {currentBoard.rows.map((row, rIdx) => {
                const padLeft = maxOffset - row.keyCharIndex;
                const isRowSolved = solvedRowIndices.has(rIdx);
                const isActive = rIdx === activeRow;

                return (
                  <div
                    key={`row-${rIdx}`}
                    onClick={() => {
                      setActiveRow(rIdx);
                      hiddenInputRef.current?.focus();
                    }}
                    className={`flex items-center gap-1.5 p-1.5 rounded-2xl transition-all cursor-pointer ${
                      isActive
                        ? "bg-amber-500/10 dark:bg-amber-400/10 ring-2 ring-amber-400/40"
                        : isRowSolved
                          ? "bg-emerald-500/5 dark:bg-emerald-500/10"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    {/* Row Number Badge */}
                    <div className="w-7 text-right pr-1 flex items-center justify-end">
                      {isRowSolved ? (
                        <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-xs font-black text-slate-400 font-mono">
                          {rIdx + 1}.
                        </span>
                      )}
                    </div>

                    {/* Left padding blocks to perfectly align the vertical column */}
                    {Array.from({ length: padLeft }).map((_, i) => (
                      <div
                        key={`pad-${rIdx}-${i}`}
                        className="w-8 h-8 sm:w-11 sm:h-11 invisible shrink-0"
                      />
                    ))}

                    {/* Row Letter Cells */}
                    {row.word.split("").map((_, cIdx) => {
                      const isKeyCell = cIdx === row.keyCharIndex;
                      const userVal = userInputs[rIdx]?.[cIdx] || "";
                      const isSelectedCell = isActive && activeCol === cIdx;
                      const isWrong = wrongCells.has(`${rIdx}-${cIdx}`);

                      let cellStyle = "bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100";

                      if (isWrong) {
                        cellStyle = "bg-rose-100 dark:bg-rose-950/80 border-2 border-rose-500 text-rose-900 dark:text-rose-100 animate-shake ring-2 ring-rose-400/50";
                      } else if (isSelectedCell) {
                        cellStyle = "bg-amber-100 dark:bg-amber-400 text-amber-950 border-2 border-amber-500 ring-2 ring-amber-400/60 scale-105 z-10 shadow-md";
                      } else if (isRowSolved) {
                        cellStyle = isKeyCell
                          ? "bg-linear-to-b from-amber-300 to-yellow-400 text-amber-950 border-2 border-amber-500 font-black shadow-xs"
                          : "bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-black";
                      } else if (isKeyCell) {
                        // The golden vertical column cell
                        cellStyle = "bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/30 font-black";
                      }

                      return (
                        <div
                          key={`cell-${rIdx}-${cIdx}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCellClick(rIdx, cIdx);
                          }}
                          className={`relative w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center font-black text-sm sm:text-base cursor-pointer transition-all select-none shadow-2xs shrink-0 ${cellStyle}`}
                        >
                          {isKeyCell && !isRowSolved && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 shadow-2xs" />
                          )}
                          <span className="font-mono">{userVal}</span>
                        </div>
                      );
                    })}

                    {/* Quick Row Audio Button */}
                    <div className="ml-2">
                      <VocabAudioButton word={row.wordObj} compact />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hidden Input for smooth physical keyboard typing */}
          <input
            ref={hiddenInputRef}
            type="text"
            className="sr-only"
            autoComplete="off"
            spellCheck="false"
          />

          {/* Row Tools Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCheckActiveRow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Kiểm tra hàng đang chọn"
            >
              <CheckCircle2 className="size-3.5 text-blue-500" />
              <span>Kiểm tra hàng này</span>
            </button>

            <button
              type="button"
              onClick={handleRevealLetter}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Mở 1 chữ cái trong hàng (-10đ)"
            >
              <Lightbulb className="size-3.5 text-amber-500" />
              <span>Mở 1 chữ cái (-10đ)</span>
            </button>

            <button
              type="button"
              onClick={handleRevealGoldenKey}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Mở chữ cái của cột vàng (-20đ)"
            >
              <Wand2 className="size-3.5 text-amber-600" />
              <span>Mở chữ cột vàng (-20đ)</span>
            </button>

            <button
              type="button"
              onClick={initializeBoard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer"
              title="Làm lại ô chữ này từ đầu"
            >
              <RotateCcw className="size-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: ĐOÁN TỪ KHÓA BÍ ẨN (EARLY VICTORY GUESS MODAL) */}
      {guessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-linear-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center shadow-lg shadow-amber-500/25">
                <Key className="size-7" />
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Đoán Từ Khóa Dọc Bí Ẩn
              </h3>
              <p className="text-xs text-slate-500">
                Độ dài: <strong className="text-amber-600">{currentBoard.keyword.length} chữ cái</strong> · Còn <strong>{unsolvedRowsCount}</strong> hàng chưa mở
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 font-medium space-y-1">
              <p className="flex items-center gap-1.5 font-bold">
                <Sparkles className="size-4 text-amber-500" />
                Thưởng đoán sớm: +{potentialBonus} điểm!
              </p>
              <p className="text-[11px] opacity-80">
                Nếu đoán đúng, bạn sẽ chiến thắng ngay lập tức mà không cần giải các hàng còn lại. Nếu đoán sai sẽ mất 1 lượt cơ hội.
              </p>
            </div>

            {/* Guess Input */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                Nhập từ khóa dự đoán (tiếng Anh):
              </label>
              <input
                type="text"
                autoFocus
                value={guessInput}
                maxLength={currentBoard.keyword.length + 5}
                onChange={(e) => {
                  setGuessInput(e.target.value.toUpperCase());
                  setGuessError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleConfirmGuessKeyword();
                }}
                placeholder={`Ví dụ: ${currentBoard.keyword.length} chữ cái...`}
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-black text-lg uppercase tracking-wider text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              {guessError && (
                <p className="text-xs font-bold text-rose-500 text-center animate-shake">
                  {guessError}
                </p>
              )}
            </div>

            {/* Modal Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setGuessModalOpen(false)}
                className="py-3 px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-all"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmGuessKeyword}
                disabled={!guessInput.trim()}
                className="py-3 px-4 rounded-2xl bg-linear-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-amber-950 text-xs font-black shadow-lg shadow-amber-500/25 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Xác nhận đoán
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
