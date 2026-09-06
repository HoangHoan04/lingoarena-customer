"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import VocabWordImage from "@/components/vocabulary/VocabWordImage";
import HangmanBalloonScene from "./HangmanBalloonScene";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Heart,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Palette,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";

type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";
type VisualTheme = "BALLOONS" | "CLASSIC";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function HangmanGame({ words, onFinish }: GameProps) {
  // 1. Filter eligible words (>= 3 chars, purely letters/spaces)
  const baseWords = useMemo(
    () =>
      words.filter(
        (w) =>
          w.headword &&
          /^[a-zA-Z\s-]+$/.test(w.headword.trim()) &&
          w.headword.trim().length >= 3 &&
          (w.meaningVi || w.definitionVi || w.definitionEn),
      ),
    [words],
  );

  // Settings
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("EASY");
  const [visualTheme, setVisualTheme] = useState<VisualTheme>("BALLOONS");

  // Max wrong guesses based on difficulty
  const maxWrong = useMemo(() => {
    switch (difficulty) {
      case "EASY":
        return 7;
      case "MEDIUM":
        return 6;
      case "HARD":
        return 5;
      default:
        return 6;
    }
  }, [difficulty]);

  // Filter words by difficulty
  const eligibleWords = useMemo(() => {
    if (difficulty === "EASY") {
      const filtered = baseWords.filter((w) => w.headword.trim().length <= 6);
      return filtered.length > 0 ? filtered : baseWords;
    }
    if (difficulty === "MEDIUM") {
      const filtered = baseWords.filter(
        (w) => w.headword.trim().length >= 5 && w.headword.trim().length <= 8,
      );
      return filtered.length > 0 ? filtered : baseWords;
    }
    if (difficulty === "HARD") {
      const filtered = baseWords.filter((w) => w.headword.trim().length >= 7);
      return filtered.length > 0 ? filtered : baseWords;
    }
    return baseWords;
  }, [baseWords, difficulty]);

  // Game state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [guessedLetters, setGuessedLetters] = useState<Set<string>>(new Set());
  const [disabledLetters, setDisabledLetters] = useState<Set<string>>(new Set());
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showMeaningInHard, setShowMeaningInHard] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const currentWord = eligibleWords[currentIndex];
  const targetWord = useMemo(
    () => (currentWord?.headword || "").trim().toUpperCase(),
    [currentWord],
  );

  // Set of target letters (excluding spaces/hyphens)
  const targetLetterSet = useMemo(() => {
    const letters = new Set<string>();
    for (const char of targetWord) {
      if (char >= "A" && char <= "Z") letters.add(char);
    }
    return letters;
  }, [targetWord]);

  // Check if current word is won
  const isWon = useMemo(() => {
    if (!targetWord || targetLetterSet.size === 0) return false;
    for (const char of targetLetterSet) {
      if (!guessedLetters.has(char)) return false;
    }
    return true;
  }, [targetWord, targetLetterSet, guessedLetters]);

  // Check if current word is lost
  const isLost = wrongGuesses.length >= maxWrong;

  // Reset state when word or difficulty changes
  useEffect(() => {
    setGuessedLetters(new Set());
    setDisabledLetters(new Set());
    setWrongGuesses([]);
    setHintsUsed(0);
    setShowMeaningInHard(false);
    setFeedback(null);
  }, [currentIndex, difficulty, targetWord]);

  // Handle Win/Loss effects
  useEffect(() => {
    if (isWon && currentWord) {
      playSuccessSound();
      pronounceWord(currentWord, "us");

      const remainingLives = Math.max(0, maxWrong - wrongGuesses.length);
      const basePoints = difficulty === "HARD" ? 60 : difficulty === "MEDIUM" ? 45 : 30;
      const livesBonus = remainingLives * 15;
      const streakBonus = streak * 5;
      const hintDeduction = hintsUsed * 10;
      const earned = Math.max(10, basePoints + livesBonus + streakBonus - hintDeduction);

      setScore((s) => s + earned);
      setStreak((s) => {
        const next = s + 1;
        setMaxStreak((m) => Math.max(m, next));
        return next;
      });
      setSolvedCount((c) => c + 1);

      setFeedback({
        type: "success",
        message: `🎉 Xuất sắc! Bạn đã giải đúng từ "${targetWord}" (+${earned} điểm)!`,
      });
    } else if (isLost && currentWord) {
      playErrorSound();
      pronounceWord(currentWord, "us");
      setStreak(0);
      setFeedback({
        type: "error",
        message: `Hết cơ hội! Đáp án đúng là "${targetWord}". Hãy học từ và sang từ tiếp theo nhé!`,
      });
    }
  }, [isWon, isLost]);

  // Handle letter guess
  const handleGuess = useCallback(
    (letter: string) => {
      if (isWon || isLost || guessedLetters.has(letter) || disabledLetters.has(letter)) {
        return;
      }

      setGuessedLetters((prev) => new Set(prev).add(letter));

      if (targetLetterSet.has(letter)) {
        playSuccessSound();
      } else {
        playErrorSound();
        setWrongGuesses((prev) => [...prev, letter]);
      }
    },
    [disabledLetters, guessedLetters, isLost, isWon, targetLetterSet],
  );

  // Physical keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (isWon || isLost || isCompleted) return;

      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) {
        e.preventDefault();
        handleGuess(key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleGuess, isCompleted, isLost, isWon]);

  // Advance to next word
  const handleNextWord = useCallback(() => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsCompleted(true);
      if (onFinish) {
        onFinish({
          score: score,
          accuracy: Math.round(
            ((solvedCount + (isWon ? 1 : 0)) / Math.max(eligibleWords.length, 1)) *
              100,
          ),
          total: eligibleWords.length,
        });
      }
    }
  }, [currentIndex, eligibleWords.length, isWon, onFinish, score, solvedCount]);

  // Hint 1: Reveal 1 unrevealed letter in word
  const handleHintRevealLetter = useCallback(() => {
    if (isWon || isLost) return;

    const unrevealedLetters = Array.from(targetLetterSet).filter(
      (c) => !guessedLetters.has(c),
    );

    if (unrevealedLetters.length === 0) return;

    const randomLetter =
      unrevealedLetters[Math.floor(Math.random() * unrevealedLetters.length)];

    setGuessedLetters((prev) => new Set(prev).add(randomLetter));
    setHintsUsed((h) => h + 1);
    setScore((s) => Math.max(0, s - 10));
    playSuccessSound();

    setFeedback({
      type: "info",
      message: `Đã mở chữ cái '${randomLetter}' (-10 điểm)!`,
    });
  }, [guessedLetters, isLost, isWon, targetLetterSet]);

  // Hint 2: 50/50 - Eliminate 3 wrong letters from the keyboard
  const handleHintEliminateThree = useCallback(() => {
    if (isWon || isLost) return;

    // Available wrong letters in alphabet not yet guessed or disabled
    const availableWrong = ALPHABET.filter(
      (l) =>
        !targetLetterSet.has(l) &&
        !guessedLetters.has(l) &&
        !disabledLetters.has(l),
    );

    if (availableWrong.length === 0) {
      setFeedback({
        type: "info",
        message: "Không còn chữ cái sai nào để loại trừ!",
      });
      return;
    }

    // Pick up to 3 random wrong letters
    const toDisable = availableWrong
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.min(3, availableWrong.length));

    setDisabledLetters((prev) => {
      const updated = new Set(prev);
      toDisable.forEach((l) => updated.add(l));
      return updated;
    });

    setHintsUsed((h) => h + 1);
    setScore((s) => Math.max(0, s - 10));

    setFeedback({
      type: "info",
      message: `Đã loại trừ 3 chữ cái sai: ${toDisable.join(", ")} (-10 điểm)!`,
    });
  }, [disabledLetters, guessedLetters, isLost, isWon, targetLetterSet]);

  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setSolvedCount(0);
    setIsCompleted(false);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
        <p className="text-slate-500 font-bold">
          Bộ từ vựng này không có đủ từ thích hợp để chơi Hangman.
        </p>
      </div>
    );
  }

  const remainingLives = Math.max(0, maxWrong - wrongGuesses.length);
  const ipa = formatIpa(currentWord);
  const isMeaningHidden = difficulty === "HARD" && !showMeaningInHard;

  // Masked example sentence
  const maskedExample = useMemo(() => {
    const raw = currentWord.examples?.[0]?.sentence || "";
    if (!raw) return "";
    const regex = new RegExp(`\\b${targetWord}\\b`, "gi");
    return raw.replace(regex, "_______");
  }, [currentWord, targetWord]);

  return (
    <div className="w-full rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
      {/* 1. Header Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
        {/* Left info badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-inner">
            <Heart className="size-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Hangman
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-xs font-bold text-slate-500">
                Từ {currentIndex + 1} / {eligibleWords.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Đoán từng chữ cái trước khi hết cơ hội
            </p>
          </div>
        </div>

        {/* Right HUD Controls: Theme, Difficulty, Streak & Score */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Visual Theme Toggle */}
          <button
            type="button"
            onClick={() =>
              setVisualTheme((t) => (t === "BALLOONS" ? "CLASSIC" : "BALLOONS"))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer transition-all"
            title="Đổi phong cách hình ảnh"
          >
            <Palette className="size-3.5 text-amber-500" />
            <span>
              {visualTheme === "BALLOONS" ? "🎈 Bóng bay" : "🪢 Kinh điển"}
            </span>
          </button>

          {/* Difficulty Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
            {(["EASY", "MEDIUM", "HARD"] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setDifficulty(lvl);
                  setCurrentIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  difficulty === lvl
                    ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-2xs font-black"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {lvl === "EASY"
                  ? "Dễ (7 mạng)"
                  : lvl === "MEDIUM"
                    ? "Vừa (6 mạng)"
                    : "Khó (5 mạng)"}
              </button>
            ))}
          </div>

          {/* Streak Combo Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-black">
            <Flame
              className={`size-4 ${streak > 0 ? "text-amber-500 fill-amber-500 animate-pulse" : "text-slate-400"}`}
            />
            <span>{streak} Streak</span>
          </div>

          {/* Score Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-black">
            <Zap className="size-4 text-blue-500 fill-blue-500" />
            <span>{score} Điểm</span>
          </div>
        </div>
      </div>

      {/* Dynamic Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-between border-b transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
              : feedback.type === "error"
                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" && (
              <CheckCircle2 className="size-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            {feedback.type === "error" && (
              <AlertCircle className="size-4.5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            {feedback.type === "info" && (
              <Sparkles className="size-4.5 text-amber-600 dark:text-amber-400 shrink-0" />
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

      {/* Main Playable Stage */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Victory Completion Dialog */}
        {isCompleted && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900 border-2 border-amber-400 dark:border-amber-700/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
              <Trophy className="size-8 fill-current" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-amber-900 dark:text-amber-300">
                Chúc Mừng Bạn Đã Hoàn Thành Hangman! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Bạn đã vượt qua toàn bộ {eligibleWords.length} câu đố từ vựng!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Từ giải đúng</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {solvedCount}/{eligibleWords.length}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Streak cao nhất</span>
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

        {/* Stage Grid: Graphic (Left) + Word Clues (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Graphic Section: Balloons or Classic SVG */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 min-h-[260px] relative overflow-hidden">
            {/* Lives Indicator Bar */}
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200/60 dark:border-slate-700/60 mb-3">
              <span className="text-xs font-bold text-slate-400">
                Cơ hội còn lại:
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: maxWrong }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`size-4 sm:size-4.5 transition-all duration-300 ${
                      i < remainingLives
                        ? "text-rose-500 fill-rose-500 scale-100"
                        : "text-slate-300 dark:text-slate-700 scale-90"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* THEME 1: BALLOONS THEME (3D Three.js with floating clouds, real balloons, pop confetti, and physics drop) */}
            {visualTheme === "BALLOONS" ? (
              <HangmanBalloonScene
                remainingLives={remainingLives}
                maxWrong={maxWrong}
                isWon={isWon}
                isLost={isLost}
              />
            ) : (
              /* THEME 2: CLASSIC SVG HANGMAN */
              <div className="w-40 h-52 flex items-center justify-center">
                <svg viewBox="0 0 160 180" className="w-full h-full stroke-current">
                  {/* Gallows Base */}
                  <line
                    x1="10"
                    y1="170"
                    x2="90"
                    y2="170"
                    strokeWidth="4"
                    className="text-slate-400 dark:text-slate-600"
                  />
                  {/* Vertical Post */}
                  <line
                    x1="30"
                    y1="170"
                    x2="30"
                    y2="20"
                    strokeWidth="4"
                    className="text-slate-400 dark:text-slate-600"
                  />
                  {/* Top Beam */}
                  <line
                    x1="28"
                    y1="20"
                    x2="110"
                    y2="20"
                    strokeWidth="4"
                    className="text-slate-400 dark:text-slate-600"
                  />
                  {/* Angled Support */}
                  <line
                    x1="30"
                    y1="50"
                    x2="60"
                    y2="20"
                    strokeWidth="3"
                    className="text-slate-400 dark:text-slate-600"
                  />
                  {/* Rope */}
                  <line
                    x1="110"
                    y1="20"
                    x2="110"
                    y2="45"
                    strokeWidth="2.5"
                    className="text-amber-600"
                    strokeDasharray="2,2"
                  />

                  {/* Hangman Person parts */}
                  {/* 1. Head */}
                  {wrongGuesses.length >= 1 && (
                    <circle
                      cx="110"
                      cy="60"
                      r="14"
                      strokeWidth="3"
                      className="text-rose-500 fill-rose-50 dark:fill-rose-950/40"
                    />
                  )}
                  {/* 2. Body */}
                  {wrongGuesses.length >= 2 && (
                    <line
                      x1="110"
                      y1="74"
                      x2="110"
                      y2="115"
                      strokeWidth="3"
                      className="text-rose-500"
                    />
                  )}
                  {/* 3. Left Arm */}
                  {wrongGuesses.length >= 3 && (
                    <line
                      x1="110"
                      y1="85"
                      x2="90"
                      y2="102"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="text-rose-500"
                    />
                  )}
                  {/* 4. Right Arm */}
                  {wrongGuesses.length >= 4 && (
                    <line
                      x1="110"
                      y1="85"
                      x2="130"
                      y2="102"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="text-rose-500"
                    />
                  )}
                  {/* 5. Left Leg */}
                  {wrongGuesses.length >= 5 && (
                    <line
                      x1="110"
                      y1="115"
                      x2="92"
                      y2="145"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="text-rose-500"
                    />
                  )}
                  {/* 6. Right Leg */}
                  {wrongGuesses.length >= 6 && (
                    <line
                      x1="110"
                      y1="115"
                      x2="128"
                      y2="145"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="text-rose-500"
                    />
                  )}
                </svg>
              </div>
            )}
          </div>

          {/* Clues & Word Rack Section (Right) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Clue Box with Image */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Gợi ý nghĩa & ngữ cảnh
                </span>
                <div className="flex items-center gap-2">
                  <VocabAudioButton word={currentWord} compact />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
                {!isMeaningHidden && currentWord && (
                  <VocabWordImage
                    word={currentWord}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 relative shadow-sm"
                  />
                )}

                <div className="flex-1 space-y-1">
                  {isMeaningHidden ? (
                    <div className="py-2 space-y-2 text-center">
                      <p className="text-xs sm:text-sm font-bold text-slate-400 italic">
                        (Đang ở chế độ Khó: Nghĩa & ảnh bị ẩn để thử thách khả năng đoán chữ)
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMeaningInHard(true);
                          setScore((s) => Math.max(0, s - 5));
                          setFeedback({
                            type: "info",
                            message: "Đã mở nghĩa tiếng Việt & ảnh minh họa (-5 điểm)",
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 text-xs font-bold border border-rose-300 dark:border-rose-700 cursor-pointer shadow-2xs transition-all"
                      >
                        <Eye className="size-3.5" />
                        <span>Xem gợi ý nghĩa (-5đ)</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                        {currentWord.meaningVi}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Từ loại:{" "}
                        <strong className="uppercase text-slate-700 dark:text-slate-300">
                          {currentWord.partOfSpeech || "từ vựng"}
                        </strong>{" "}
                        {ipa && `· [${ipa}]`}
                      </p>
                      {maskedExample && (
                        <p className="text-xs text-slate-500 italic mt-1 max-w-lg">
                          &ldquo;{maskedExample}&rdquo;
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Word Letter Slots */}
            <div className="flex flex-wrap gap-2 sm:gap-3 justify-center py-3">
              {targetWord.split("").map((char, index) => {
                if (char === " " || char === "-") {
                  return (
                    <div
                      key={`sep-${index}`}
                      className="w-4 sm:w-6 flex items-center justify-center font-bold text-slate-400 text-xl"
                    >
                      {char}
                    </div>
                  );
                }

                const isRevealed = guessedLetters.has(char) || isLost;
                const isMissed = isLost && !guessedLetters.has(char);

                return (
                  <div
                    key={`slot-${index}`}
                    className={`w-11 h-14 sm:w-14 sm:h-17 rounded-2xl flex items-center justify-center font-black text-xl sm:text-3xl transition-all duration-200 select-none shadow-sm ${
                      isRevealed
                        ? isMissed
                          ? "bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-400 text-rose-600 dark:text-rose-300 animate-pulse"
                          : isWon
                            ? "bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-md shadow-emerald-500/30 scale-105"
                            : "bg-white dark:bg-slate-800 border-2 border-primary dark:border-[#7b9bee] text-primary dark:text-[#7b9bee]"
                        : "border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/30 text-transparent"
                    }`}
                  >
                    <span className="font-mono">{isRevealed ? char : ""}</span>
                  </div>
                );
              })}
            </div>

            {/* Victory / Defeat Action Banner */}
            {(isWon || isLost) && (
              <div
                className={`p-4 rounded-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${
                  isWon
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  {isWon ? (
                    <CheckCircle2 className="size-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="size-6 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-black">
                      {isWon
                        ? "Chính xác! Bạn đã cứu được người bạn nhỏ!"
                        : "Rất tiếc! Bạn đã hết lượt cơ hội."}
                    </p>
                    <p className="text-xs font-semibold opacity-90">
                      Từ vựng: <strong>{currentWord.headword}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <VocabAudioButton word={currentWord} compact />
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-black shadow-md shadow-primary/20 cursor-pointer transition-transform hover:scale-102"
                  >
                    <span>
                      {currentIndex + 1 < eligibleWords.length
                        ? "Từ tiếp theo"
                        : "Xem kết quả"}
                    </span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Virtual Keyboard (A - Z) */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between text-xs text-slate-500 px-2">
            <span className="font-bold">
              Bảng chữ cái A - Z (Bấm hoặc gõ phím trực tiếp):
            </span>
            <div className="flex items-center gap-2">
              {/* Hint 1: Reveal 1 Letter */}
              <button
                type="button"
                onClick={handleHintRevealLetter}
                disabled={isWon || isLost}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 font-bold transition-all cursor-pointer disabled:opacity-40 shadow-2xs"
              >
                <KeyRound className="size-3 text-amber-500" />
                <span>Mở 1 chữ (-10đ)</span>
              </button>

              {/* Hint 2: 50/50 Eliminate 3 wrong */}
              <button
                type="button"
                onClick={handleHintEliminateThree}
                disabled={isWon || isLost}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 font-bold transition-all cursor-pointer disabled:opacity-40 shadow-2xs"
              >
                <Sparkles className="size-3 text-blue-500" />
                <span>Loại 3 chữ sai (-10đ)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center max-w-3xl mx-auto py-1">
            {ALPHABET.map((letter) => {
              const isGuessed = guessedLetters.has(letter);
              const isDisabled = disabledLetters.has(letter);
              const isCorrect = isGuessed && targetLetterSet.has(letter);
              const isWrong = isGuessed && !targetLetterSet.has(letter);

              return (
                <button
                  key={letter}
                  type="button"
                  disabled={isGuessed || isDisabled || isWon || isLost}
                  onClick={() => handleGuess(letter)}
                  className={`w-9 h-11 sm:w-12 sm:h-14 rounded-2xl font-black text-sm sm:text-base transition-all duration-150 select-none shadow-2xs active:scale-95 ${
                    isCorrect
                      ? "bg-emerald-500 text-white shadow-emerald-500/20 cursor-default opacity-90 scale-102"
                      : isWrong
                        ? "bg-rose-100 dark:bg-rose-950/40 text-rose-400 border border-rose-300 dark:border-rose-800 line-through opacity-40 cursor-default"
                        : isDisabled
                          ? "bg-slate-100 dark:bg-slate-800/40 text-slate-300 dark:text-slate-700 opacity-30 cursor-not-allowed"
                          : "bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  }`}
                >
                  <span className="font-mono">{letter}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
