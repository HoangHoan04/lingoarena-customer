"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import VocabWordImage from "@/components/vocabulary/VocabWordImage";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Keyboard as KeyboardIcon,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";
type AnswerMode = "CHOICE" | "KEYBOARD";

const MAX_TRIES_PER_WORD = 3;

export default function MissingLetterGame({ words, onFinish }: GameProps) {
  // Filter eligible words with length >= 4
  const eligibleWords = useMemo(
    () =>
      words.filter(
        (w) =>
          w.headword &&
          /^[a-zA-Z]+$/.test(w.headword.trim()) &&
          w.headword.trim().length >= 4 &&
          (w.meaningVi || w.definitionVi || w.definitionEn),
      ),
    [words],
  );

  // Settings
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("EASY");
  const [answerMode, setAnswerMode] = useState<AnswerMode>("CHOICE");
  const [showMeaningInHard, setShowMeaningInHard] = useState(false);

  // Game state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [missingIndices, setMissingIndices] = useState<number[]>([]);
  const [filledLetters, setFilledLetters] = useState<Record<number, string>>({});
  const [options, setOptions] = useState<string[]>([]);
  const [activeBlankIndex, setActiveBlankIndex] = useState<number>(0);
  const [shakingIndex, setShakingIndex] = useState<number | null>(null);

  // Tries & Errors for current word
  const [triesLeft, setTriesLeft] = useState<number>(MAX_TRIES_PER_WORD);
  const [hasFailedCurrentWord, setHasFailedCurrentWord] = useState(false);

  // Performance stats
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctWordsCount, setCorrectWordsCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Toast / Feedback
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  // Auto-dismiss toast
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const currentWord = eligibleWords[currentIndex];
  const targetWord = useMemo(
    () => (currentWord?.headword || "").toUpperCase().trim(),
    [currentWord],
  );

  // Setup missing blanks and options for current word
  const setupWord = useCallback(() => {
    if (!targetWord) return;

    const len = targetWord.length;
    let count = 1;
    if (difficulty === "EASY") {
      count = 1;
    } else if (difficulty === "MEDIUM") {
      count = Math.min(2, len - 2);
    } else {
      // HARD
      count = len >= 7 ? 3 : 2;
    }

    const indices: number[] = [];

    if (difficulty === "EASY") {
      // Pick 1 position in the middle (avoid first and last letters for warm-up)
      const possibleMiddle = [];
      for (let i = 1; i < len - 1; i++) {
        possibleMiddle.push(i);
      }
      const chosen =
        possibleMiddle.length > 0
          ? possibleMiddle[Math.floor(Math.random() * possibleMiddle.length)]
          : 1;
      indices.push(chosen);
    } else {
      // Medium / Hard: pick random positions
      const pool = Array.from({ length: len }, (_, i) => i);
      const shuffledPool = shuffleArray(pool);
      for (let i = 0; i < count && i < shuffledPool.length; i++) {
        indices.push(shuffledPool[i]);
      }
      indices.sort((a, b) => a - b);
    }

    setMissingIndices(indices);
    setFilledLetters({});
    setActiveBlankIndex(indices[0]);
    setIsSolved(false);
    setHasFailedCurrentWord(false);
    setTriesLeft(MAX_TRIES_PER_WORD);
    setShowMeaningInHard(false);

    // Generate smart options pool:
    // Needed correct letters + 4-5 distractors
    const neededLetters = indices.map((idx) => targetWord[idx]);
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const distractors: string[] = [];

    while (distractors.length < 5) {
      const char = alphabet[Math.floor(Math.random() * alphabet.length)];
      if (!neededLetters.includes(char) && !distractors.includes(char)) {
        distractors.push(char);
      }
    }

    setOptions(shuffleArray([...neededLetters, ...distractors]));
  }, [targetWord, difficulty]);

  useEffect(() => {
    setupWord();
  }, [setupWord]);

  // Next unfilled missing blank
  const getNextUnfilledIndex = useCallback(
    (filled: Record<number, string>) => {
      return missingIndices.find((idx) => !filled[idx]);
    },
    [missingIndices],
  );

  // Handle Inputting or Picking a Letter
  const handleInputLetter = useCallback(
    (char: string) => {
      if (isSolved || hasFailedCurrentWord || !targetWord) return;

      const upper = char.toUpperCase();
      const expected = targetWord[activeBlankIndex];

      if (upper === expected) {
        // CORRECT LETTER!
        playSuccessSound();
        const nextFilled = { ...filledLetters, [activeBlankIndex]: upper };
        setFilledLetters(nextFilled);

        // Check if all missing blanks in the word are filled
        const allFilled = missingIndices.every((idx) => Boolean(nextFilled[idx]));

        if (allFilled) {
          // WORD FULLY SOLVED!
          setIsSolved(true);
          pronounceWord(currentWord);

          const newStreak = streak + 1;
          setStreak(newStreak);
          setMaxStreak((prev) => Math.max(prev, newStreak));
          setCorrectWordsCount((c) => c + 1);

          const earnedScore = 20 + Math.min(newStreak * 5, 20);
          const nextScore = score + earnedScore;
          setScore(nextScore);

          setFeedback({
            type: "success",
            message: `🎉 Chính xác: ${currentWord.headword} (${currentWord.meaningVi}) (+${earnedScore}đ)!`,
          });

          // Check if this was the last word
          if (currentIndex + 1 >= eligibleWords.length) {
            setTimeout(() => {
              setIsCompleted(true);
              if (onFinishRef.current && !hasFinishedRef.current) {
                hasFinishedRef.current = true;
                onFinishRef.current({
                  score: nextScore,
                  accuracy: Math.round(((correctWordsCount + 1) / eligibleWords.length) * 100),
                  total: eligibleWords.length,
                });
              }
            }, 1200);
          }
        } else {
          // Advance to next unfilled blank
          const nextIdx = getNextUnfilledIndex(nextFilled);
          if (nextIdx !== undefined) {
            setActiveBlankIndex(nextIdx);
          }
        }
      } else {
        // WRONG LETTER!
        playErrorSound();
        setShakingIndex(activeBlankIndex);
        setTimeout(() => setShakingIndex(null), 600);

        if (difficulty !== "EASY") {
          const nextTries = triesLeft - 1;
          setTriesLeft(nextTries);
          setStreak(0);

          if (nextTries <= 0) {
            // Out of tries: automatically reveal answer so player learns
            setHasFailedCurrentWord(true);
            const fullWordLetters: Record<number, string> = {};
            missingIndices.forEach((idx) => {
              fullWordLetters[idx] = targetWord[idx];
            });
            setFilledLetters(fullWordLetters);

            setFeedback({
              type: "error",
              message: `❌ Hết lượt thử cho từ này! Đáp án đúng là: ${targetWord}`,
            });
          } else {
            setFeedback({
              type: "error",
              message: `Chữ '${upper}' chưa đúng! Còn ${nextTries} lượt thử.`,
            });
          }
        } else {
          // Easy mode: gentle notification, zero lives penalty
          setFeedback({
            type: "error",
            message: `Chữ '${upper}' chưa đúng, hãy thử chữ cái khác!`,
          });
        }
      }
    },
    [
      isSolved,
      hasFailedCurrentWord,
      targetWord,
      activeBlankIndex,
      currentWord,
      filledLetters,
      missingIndices,
      streak,
      score,
      currentIndex,
      eligibleWords.length,
      correctWordsCount,
      getNextUnfilledIndex,
      difficulty,
      triesLeft,
    ],
  );

  // Keyboard navigation & typing listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSolved || hasFailedCurrentWord || isCompleted) return;

      if (e.key === "Backspace") {
        e.preventDefault();
        // Clear active blank or step back
        if (filledLetters[activeBlankIndex]) {
          const next = { ...filledLetters };
          delete next[activeBlankIndex];
          setFilledLetters(next);
        } else {
          // Find previous missing blank
          const currentPosInMissing = missingIndices.indexOf(activeBlankIndex);
          if (currentPosInMissing > 0) {
            const prevMissingIdx = missingIndices[currentPosInMissing - 1];
            setActiveBlankIndex(prevMissingIdx);
            const next = { ...filledLetters };
            delete next[prevMissingIdx];
            setFilledLetters(next);
          }
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentPosInMissing = missingIndices.indexOf(activeBlankIndex);
        if (currentPosInMissing < missingIndices.length - 1) {
          setActiveBlankIndex(missingIndices[currentPosInMissing + 1]);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const currentPosInMissing = missingIndices.indexOf(activeBlankIndex);
        if (currentPosInMissing > 0) {
          setActiveBlankIndex(missingIndices[currentPosInMissing - 1]);
        }
      } else if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleInputLetter(e.key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isSolved,
    hasFailedCurrentWord,
    isCompleted,
    filledLetters,
    activeBlankIndex,
    missingIndices,
    handleInputLetter,
  ]);

  // Hint Tool: Reveals current blank letter (-10 pts)
  const handleRevealBlank = () => {
    if (isSolved || hasFailedCurrentWord || !targetWord) return;

    const expected = targetWord[activeBlankIndex];
    if (!expected) return;

    setHintsUsed((h) => h + 1);
    setScore((s) => Math.max(0, s - 10));
    setFeedback({
      type: "info",
      message: `💡 Gợi ý: Đã điền chữ '${expected}' tại ô trống (-10 điểm)!`,
    });

    handleInputLetter(expected);
  };

  // Next Word
  const handleNextWord = () => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsCompleted(true);
      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        onFinishRef.current({
          score,
          accuracy: Math.round((correctWordsCount / eligibleWords.length) * 100),
          total: eligibleWords.length,
        });
      }
    }
  };

  // Reset Game
  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectWordsCount(0);
    setHintsUsed(0);
    setIsCompleted(false);
    hasFinishedRef.current = false;
    setupWord();
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="w-full p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4 max-w-lg mx-auto shadow-xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto shadow-md">
          <HelpCircle className="size-8" />
        </div>
        <h3 className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100">
          Chưa đủ từ vựng để chơi Điền Chữ Còn Thiếu
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Trò chơi yêu cầu các từ vựng có độ dài từ 4 chữ cái trở lên. Vui lòng chọn bài học có từ vựng phong phú hơn!
        </p>
      </div>
    );
  }

  const ipa = formatIpa(currentWord);
  const isMeaningHidden = difficulty === "HARD" && !showMeaningInHard && !isSolved && !hasFailedCurrentWord;

  return (
    <div className="w-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden select-none">
      {/* Top HUD Header: Progress, Level, Streak, Score */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Progress & Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-amber-400 to-yellow-500 text-amber-950 flex items-center justify-center shadow-md">
              <Sparkles className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Điền Chữ Còn Thiếu
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-black">
                  Từ {currentIndex + 1}/{eligibleWords.length}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Quan sát từ vựng và chọn hoặc gõ chữ cái còn thiếu vào ô trống.
              </p>
            </div>
          </div>

          {/* Controls: Difficulty, Mode, Streak, Score */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Difficulty Selector */}
            <div className="inline-flex rounded-xl p-0.5 bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              {(["EASY", "MEDIUM", "HARD"] as DifficultyLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    difficulty === level
                      ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs font-black"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  {level === "EASY" ? "Dễ" : level === "MEDIUM" ? "Vừa" : "Khó"}
                </button>
              ))}
            </div>

            {/* Streak */}
            {streak > 1 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-black animate-pulse">
                <Flame className="size-3.5 fill-current" />
                <span>x{streak} chuỗi!</span>
              </div>
            )}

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
      </div>

      {/* Main Play Body */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Victory Completion Banner */}
        {isCompleted && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900 border-2 border-amber-400 dark:border-amber-700/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
              <Trophy className="size-8 fill-current" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-amber-900 dark:text-amber-300">
                Hoàn Thành Khởi Động Từ Vựng! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Bạn đã vượt qua toàn bộ {eligibleWords.length} câu đố điền chữ còn thiếu!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto py-1">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Đúng</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {correctWordsCount}/{eligibleWords.length}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Chuỗi cao nhất</span>
                <strong className="text-base font-black text-amber-600 font-mono">
                  {maxStreak}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Tổng điểm</span>
                <strong className="text-base font-black text-blue-600 font-mono">
                  {score}
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-amber-950 font-black text-sm cursor-pointer shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <RotateCcw className="size-4" />
                <span>Chơi lại lượt mới</span>
              </button>
            </div>
          </div>
        )}

        {/* Word Meaning & Context Clue Box */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3 relative">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Gợi ý nghĩa & ngữ cảnh
            </span>
            <div className="flex items-center gap-2">
              <VocabAudioButton word={currentWord} compact />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            {!isMeaningHidden && currentWord && (
              <VocabWordImage
                word={currentWord}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 relative shadow-sm"
              />
            )}

            <div className="flex-1 text-center sm:text-left space-y-1">
              {isMeaningHidden ? (
                <div className="py-2 space-y-2 text-center">
                  <p className="text-base sm:text-lg font-bold text-slate-400 italic">
                    (Đang ở chế độ Thử thách: Nghĩa tiếng Việt bị ẩn để rèn nhận diện mặt chữ)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMeaningInHard(true);
                      setScore((s) => Math.max(0, s - 5));
                      setFeedback({
                        type: "info",
                        message: "Đã mở nghĩa tiếng Việt & hình ảnh (-5 điểm)",
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 text-xs font-bold border border-amber-300 dark:border-amber-700 cursor-pointer shadow-2xs transition-all"
                  >
                    <Eye className="size-3.5" />
                    <span>Xem gợi ý nghĩa & hình ảnh (-5đ)</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    {currentWord.meaningVi}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Từ loại: <strong className="uppercase text-slate-700 dark:text-slate-300">{currentWord.partOfSpeech || "từ vựng"}</strong> {ipa && `· [${ipa}]`}
                  </p>
                  {currentWord.examples?.[0]?.sentence && (
                    <p className="text-xs text-slate-500 italic mt-1 max-w-xl">
                      &ldquo;{currentWord.examples[0].sentence}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {difficulty !== "EASY" && (
            <div className="text-[11px] font-bold text-slate-400 pt-1 text-center">
              Lượt thử còn lại cho từ này:{" "}
              <strong className={triesLeft === 1 ? "text-rose-500 animate-pulse" : "text-amber-600"}>
                {triesLeft}/{MAX_TRIES_PER_WORD}
              </strong>
            </div>
          )}
        </div>

        {/* Word Display with Missing Blanks */}
        <div className="flex flex-wrap gap-2 sm:gap-3.5 justify-center py-4 sm:py-6">
          {targetWord.split("").map((char, index) => {
            const isMissing = missingIndices.includes(index);
            const filled = filledLetters[index];
            const isActive = index === activeBlankIndex;
            const isShaking = shakingIndex === index;

            if (!isMissing) {
              return (
                <div
                  key={`char-${index}`}
                  className="w-11 h-14 sm:w-14 sm:h-18 rounded-2xl flex items-center justify-center text-xl sm:text-3xl font-black bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-2 border-slate-200/90 dark:border-slate-700 shadow-2xs"
                >
                  <span className="font-mono">{char}</span>
                </div>
              );
            }

            return (
              <div
                key={`blank-${index}`}
                onClick={() => {
                  if (!isSolved && !hasFailedCurrentWord) {
                    setActiveBlankIndex(index);
                    hiddenInputRef.current?.focus();
                  }
                }}
                className={`w-11 h-14 sm:w-14 sm:h-18 rounded-2xl flex items-center justify-center text-xl sm:text-3xl font-black transition-all cursor-pointer shadow-sm ${
                  isShaking
                    ? "border-2 border-rose-500 bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-200 animate-shake ring-4 ring-rose-400/50"
                    : isSolved
                      ? "border-2 border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300 scale-105"
                      : hasFailedCurrentWord
                        ? "border-2 border-rose-400 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                        : filled
                          ? "border-2 border-emerald-400 bg-emerald-50/80 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-mono"
                          : isActive
                            ? "border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 ring-4 ring-amber-400/60 scale-105 animate-pulse"
                            : "border-2 border-dashed border-amber-400/80 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500"
                }`}
              >
                <span className="font-mono">{filled || "_"}</span>
              </div>
            );
          })}
        </div>

        {/* Answer Mode Selector Tabs: Choice vs Keyboard */}
        <div className="flex justify-center gap-2">
          <div className="inline-flex rounded-2xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
            <button
              type="button"
              onClick={() => setAnswerMode("CHOICE")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                answerMode === "CHOICE"
                  ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm font-black"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="size-3.5" />
              <span>Chọn chữ cái gợi ý</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAnswerMode("KEYBOARD");
                hiddenInputRef.current?.focus();
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                answerMode === "KEYBOARD"
                  ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm font-black"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <KeyboardIcon className="size-3.5" />
              <span>Gõ tự do (Bàn phím)</span>
            </button>
          </div>
        </div>

        {/* Input Methods Area */}
        {answerMode === "CHOICE" ? (
          /* Choice Letters Pad */
          <div className="space-y-3 pt-2">
            <p className="text-xs font-bold text-center text-slate-400 uppercase tracking-wider">
              Bấm chọn chữ cái để điền vào ô trống đang chọn:
            </p>
            <div className="flex flex-wrap gap-2.5 sm:gap-3.5 justify-center py-2 max-w-xl mx-auto">
              {options.map((char, idx) => (
                <button
                  key={`opt-${char}-${idx}`}
                  type="button"
                  disabled={isSolved || hasFailedCurrentWord}
                  onClick={() => handleInputLetter(char)}
                  className="w-12 h-14 sm:w-14 sm:h-16 rounded-2xl font-black text-xl sm:text-2xl font-mono bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-amber-500 hover:text-amber-950 border-2 border-slate-200 dark:border-slate-700 hover:border-amber-500 shadow-sm hover:scale-108 active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {char}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Free Typing Mode Notice */
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-center space-y-1.5 max-w-md mx-auto">
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center justify-center gap-1.5">
              <KeyboardIcon className="size-4 text-amber-500" />
              Đang ở chế độ Gõ bàn phím
            </p>
            <p className="text-[11px] text-slate-500">
              Gõ phím A-Z trên bàn phím của bạn. Ô trống sẽ tự nhảy sang chữ tiếp theo khi gõ đúng. Phím Backspace để xóa và lùi.
            </p>
          </div>
        )}

        {/* Hidden Input for Keyboard Typing */}
        <input
          ref={hiddenInputRef}
          type="text"
          className="sr-only"
          autoComplete="off"
          spellCheck="false"
        />

        {/* Word Completed or Failed Action Banner */}
        {(isSolved || hasFailedCurrentWord) && (
          <div
            className={`p-4 sm:p-5 rounded-3xl border flex flex-wrap items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300 ${
              isSolved
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200"
                : "bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {isSolved ? (
                <CheckCircle2 className="size-6 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle className="size-6 text-rose-500 shrink-0" />
              )}
              <div>
                <p className="text-xs font-black uppercase tracking-wider">
                  {isSolved ? "Chính xác tuyệt đối!" : "Học từ vựng này:"}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                    {currentWord.headword}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    — {currentWord.meaningVi}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <VocabAudioButton word={currentWord} compact />
              <button
                type="button"
                onClick={handleNextWord}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-black shadow-md shadow-primary/25 cursor-pointer transition-transform hover:scale-102 active:scale-98"
              >
                <span>{currentIndex + 1 < eligibleWords.length ? "Từ tiếp theo" : "Xem tổng kết"}</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Footer Helper Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleRevealBlank}
            disabled={isSolved || hasFailedCurrentWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            title="Mở chữ cái ở ô trống đang chọn (-10đ)"
          >
            <Lightbulb className="size-3.5 text-amber-500" />
            <span>Mở 1 chữ cái (-10đ)</span>
          </button>

          <button
            type="button"
            onClick={setupWord}
            disabled={isSolved || hasFailedCurrentWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Làm lại từ này"
          >
            <RotateCcw className="size-3.5" />
            <span>Làm lại từ này</span>
          </button>
        </div>
      </div>
    </div>
  );
}
