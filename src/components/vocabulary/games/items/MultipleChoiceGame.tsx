"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { CheckCircle2, Clock, Flame, Heart, HelpCircle, RotateCcw, Skull, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

const MAX_LIVES = 3;

export default function MultipleChoiceGame({ words, onFinish, onAnswer }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && w.meaningVi),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState<QuizOption[]>([]);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  useEffect(() => {
    if (!currentWord || eligibleWords.length < 2) return;

    // Pick 3 distractors
    const distractors = eligibleWords.filter((w) => w.id !== currentWord.id);
    const shuffledDistractors = shuffleArray(distractors).slice(0, 3);

    const generatedOptions: QuizOption[] = [
      { id: currentWord.id, text: currentWord.meaningVi, isCorrect: true },
      ...shuffledDistractors.map((d) => ({
        id: d.id,
        text: d.meaningVi,
        isCorrect: false,
      })),
    ];

    setOptions(shuffleArray(generatedOptions));
    setPickedOptionId(null);
  }, [currentIndex, currentWord, eligibleWords]);

  const handleSelectOption = (option: QuizOption) => {
    if (pickedOptionId !== null || !currentWord || isGameOver) return;

    setPickedOptionId(option.id);

    let nextLives = lives;
    if (option.isCorrect) {
      playResultFeedback(currentWord, true);
      onAnswer?.(currentWord, true);
      const points = 100 + streak * 20;
      setScore((s) => s + points);
      setStreak((s) => s + 1);
      setCorrectCount((c) => c + 1);
    } else {
      playResultFeedback(currentWord, false);
      onAnswer?.(currentWord, false);
      setStreak(0);
      nextLives = lives - 1;
      setLives(nextLives);
    }

    // Auto next after 1.2s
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
          score: score + (option.isCorrect ? 100 + streak * 20 : 0),
          accuracy: Math.round(((correctCount + (option.isCorrect ? 1 : 0)) / eligibleWords.length) * 100),
          total: eligibleWords.length,
        });
      }
    }, 1200);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để tạo Multiple Choice Quiz.
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="rounded-3xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
          <Skull className="size-8" />
        </div>
        <h3 className="text-xl font-bold text-rose-600 dark:text-rose-400">
          Hết trái tim cơ hội!
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Bạn đã chọn sai quá số lần cho phép ({MAX_LIVES} lượt). Cùng thử lại để đạt điểm tuyệt đối nhé!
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
              setPickedOptionId(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer transition-all hover:scale-105"
          >
            <RotateCcw className="size-4" /> Thử lại
          </button>
        </div>
      </div>
    );
  }

  const ipa = formatIpa(currentWord);

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-purple-500 dark:text-purple-300">
            Câu {currentIndex + 1} / {eligibleWords.length}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <Heart
                key={i}
                className={`size-4 transition-all ${
                  i < lives
                    ? "text-rose-500 dark:text-rose-300 fill-rose-500 scale-100"
                    : "text-slate-300 dark:text-slate-700 scale-90"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-slate-500">
            Điểm: <strong className="text-primary">{score}</strong>
          </span>
        </div>
      </div>

      {/* Question Headword Card */}
      <div className="text-center py-6 px-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-center gap-2">
          <VocabAudioButton word={currentWord} compact />
        </div>

        <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          {currentWord.headword}
        </h2>

        {ipa && (
          <p className="text-sm font-semibold text-slate-400">
            {ipa} {currentWord.partOfSpeech && `· (${currentWord.partOfSpeech})`}
          </p>
        )}
      </div>

      {/* 4 Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {options.map((opt, index) => {
          const isSelected = pickedOptionId === opt.id;
          const isAnswered = pickedOptionId !== null;

          let btnClass =
            "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 text-slate-800 dark:text-slate-200";

          if (isAnswered) {
            if (opt.isCorrect) {
              btnClass =
                "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-400/40 font-bold";
            } else if (isSelected && !opt.isCorrect) {
              btnClass =
                "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 ring-2 ring-rose-400/40 font-bold";
            } else {
              btnClass =
                "border-slate-200 dark:border-slate-800 opacity-40 bg-slate-50 dark:bg-slate-800/50 text-slate-400";
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(opt)}
              className={`p-4 min-h-[64px] rounded-2xl border-2 text-left font-bold text-sm sm:text-base transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer select-none active:scale-98 ${btnClass}`}
            >
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold shrink-0">
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="line-clamp-2">{opt.text}</span>
              </div>

              {isAnswered && opt.isCorrect && (
                <CheckCircle2 className="size-5 text-emerald-500 dark:text-emerald-300 shrink-0" />
              )}
              {isAnswered && isSelected && !opt.isCorrect && (
                <XCircle className="size-5 text-rose-500 dark:text-rose-300 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
