"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { Check, CheckCircle2, Flame, Heart, RotateCcw, Skull, Timer, X, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";

const MAX_LIVES = 3;

export default function TrueFalseGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && w.meaningVi),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayedMeaning, setDisplayedMeaning] = useState("");
  const [isActuallyTrue, setIsActuallyTrue] = useState(true);
  const [timeLeft, setTimeLeft] = useState(6);
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  // Setup round
  useEffect(() => {
    if (!currentWord) return;

    // 50% chance of being true
    const shouldBeTrue = Math.random() >= 0.5 || eligibleWords.length < 2;
    setIsActuallyTrue(shouldBeTrue);

    if (shouldBeTrue) {
      setDisplayedMeaning(currentWord.meaningVi);
    } else {
      const otherWords = eligibleWords.filter((w) => w.id !== currentWord.id);
      const randomOther = otherWords[Math.floor(Math.random() * otherWords.length)];
      setDisplayedMeaning(randomOther ? randomOther.meaningVi : currentWord.meaningVi);
    }

    setUserChoice(null);
    setTimeLeft(6);
  }, [currentIndex, currentWord, eligibleWords]);

  // Timer countdown
  useEffect(() => {
    if (userChoice !== null || !currentWord || isGameOver) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleAnswer(null); // time out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [userChoice, currentWord, currentIndex, isGameOver]);

  const handleAnswer = (choice: boolean | null) => {
    if (userChoice !== null || !currentWord || isGameOver) return;

    setUserChoice(choice);
    const correct = choice === isActuallyTrue;

    let nextLives = lives;
    if (correct) {
      playSuccessSound();
      const points = 100 + streak * 25 + timeLeft * 10;
      setScore((s) => s + points);
      setStreak((s) => s + 1);
      setCorrectCount((c) => c + 1);
    } else {
      playErrorSound();
      setStreak(0);
      nextLives = lives - 1;
      setLives(nextLives);
    }

    // Auto next
    setTimeout(() => {
      if (nextLives <= 0) {
        setIsGameOver(true);
        if (onFinish) {
          onFinish({
            score,
            accuracy: Math.round((correctCount / Math.max(currentIndex + 1, 1)) * 100),
            total: eligibleWords.length,
          });
        }
        return;
      }

      if (currentIndex + 1 < eligibleWords.length) {
        setCurrentIndex((i) => i + 1);
      } else if (onFinish) {
        onFinish({
          score: score + (correct ? 100 + streak * 25 : 0),
          accuracy: Math.round(((correctCount + (correct ? 1 : 0)) / eligibleWords.length) * 100),
          total: eligibleWords.length,
        });
      }
    }, 1000);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để tạo True/False Quiz.
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="rounded-3xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-600 flex items-center justify-center mx-auto">
          <Skull className="size-8" />
        </div>
        <h3 className="text-xl font-black text-rose-600 dark:text-rose-400">
          Hết trái tim cơ hội!
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Bạn đã đoán sai hoặc hết giờ {MAX_LIVES} lần. Luyện tập thêm và thử lại nhé!
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setLives(MAX_LIVES);
              setIsGameOver(false);
              setCurrentIndex(0);
              setScore(0);
              setStreak(0);
              setCorrectCount(0);
              setUserChoice(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer shadow-lg shadow-rose-500/20 transition-all hover:scale-105"
          >
            <RotateCcw className="size-4" /> Thử lại
          </button>
        </div>
      </div>
    );
  }

  const ipa = formatIpa(currentWord);

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xl space-y-6">
      {/* Header with Timer Bar */}
      <div className="space-y-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs">
          <span className="font-black uppercase tracking-wider text-rose-500">
            Câu {currentIndex + 1} / {eligibleWords.length}
          </span>
          <div className="flex items-center gap-1.5 font-black text-amber-500">
            <Timer className="size-4" />
            <span>{timeLeft}s</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <Heart
                  key={i}
                  className={`size-4 transition-all ${
                    i < lives
                      ? "text-rose-500 fill-rose-500 scale-100"
                      : "text-slate-300 dark:text-slate-700 scale-90"
                  }`}
                />
              ))}
            </div>
            <span className="font-bold text-slate-500">
              Điểm: <strong className="text-primary">{score}</strong>
            </span>
          </div>
        </div>

        {/* Countdown line */}
        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-amber-500 to-rose-500 transition-all duration-1000"
            style={{ width: `${(timeLeft / 6) * 100}%` }}
          />
        </div>
      </div>

      {/* Word vs Displayed Meaning Flash Board */}
      <div className="text-center py-8 px-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-center gap-2">
          <VocabAudioButton word={currentWord} compact />
        </div>

        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          {currentWord.headword}
        </h2>

        {ipa && <p className="text-xs text-slate-400">[{ipa}]</p>}

        <div className="w-12 h-0.5 bg-slate-300 dark:bg-slate-700 mx-auto" />

        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Nghĩa hiển thị:
          </span>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            &ldquo;{displayedMeaning}&rdquo;
          </p>
        </div>
      </div>

      {/* Big True / False Choice Buttons */}
      <div className="grid grid-cols-2 gap-4 sm:gap-6 pt-2">
        <button
          type="button"
          disabled={userChoice !== null}
          onClick={() => handleAnswer(false)}
          className={`py-5 sm:py-6 rounded-3xl border-2 flex flex-col items-center justify-center gap-2 font-black text-base sm:text-lg transition-all duration-200 cursor-pointer select-none active:scale-95 shadow-md ${
            userChoice === false
              ? !isActuallyTrue
                ? "border-emerald-500 bg-emerald-500 text-white scale-102"
                : "border-rose-500 bg-rose-500 text-white scale-102"
              : "border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 hover:scale-102"
          }`}
        >
          <X className="size-8" />
          <span>SAI (False)</span>
        </button>

        <button
          type="button"
          disabled={userChoice !== null}
          onClick={() => handleAnswer(true)}
          className={`py-5 sm:py-6 rounded-3xl border-2 flex flex-col items-center justify-center gap-2 font-black text-base sm:text-lg transition-all duration-200 cursor-pointer select-none active:scale-95 shadow-md ${
            userChoice === true
              ? isActuallyTrue
                ? "border-emerald-500 bg-emerald-500 text-white scale-102"
                : "border-rose-500 bg-rose-500 text-white scale-102"
              : "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 hover:scale-102"
          }`}
        >
          <Check className="size-8" />
          <span>ĐÚNG (True)</span>
        </button>
      </div>
    </div>
  );
}
