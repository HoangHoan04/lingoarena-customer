"use client";

import { playErrorSound, playResultFeedback, playSuccessSound, pronounceWord } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { CheckCircle2, Heart, RotateCcw, Skull, Volume2, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

interface OptionItem {
  id: string;
  headword: string;
  wordObj: VocabWord;
  isCorrect: boolean;
}

const MAX_LIVES = 3;

export default function ListenChooseGame({ words, onFinish, onAnswer }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && /^[a-zA-Z\s-]+$/.test(w.headword)),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState<OptionItem[]>([]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  useEffect(() => {
    if (!currentWord || eligibleWords.length < 2) return;

    const distractors = eligibleWords.filter((w) => w.id !== currentWord.id);
    const shuffledDistractors = shuffleArray(distractors).slice(0, 3);

    const generated: OptionItem[] = [
      { id: currentWord.id, headword: currentWord.headword, wordObj: currentWord, isCorrect: true },
      ...shuffledDistractors.map((d) => ({
        id: d.id,
        headword: d.headword,
        wordObj: d,
        isCorrect: false,
      })),
    ];

    setOptions(shuffleArray(generated));
    setPickedId(null);

    const timer = setTimeout(() => {
      pronounceWord(currentWord, "us");
    }, 250);

    return () => clearTimeout(timer);
  }, [currentIndex, currentWord, eligibleWords]);

  const handleSelect = (option: OptionItem) => {
    if (pickedId !== null || !currentWord || isGameOver) return;

    setPickedId(option.id);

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
    }, 1300);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Listen & Choose.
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
          Bạn đã chọn sai {MAX_LIVES} lần. Hãy luyện thính giác từ vựng và thử lại nhé!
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
              setPickedId(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer transition-all hover:scale-105"
          >
            <RotateCcw className="size-4" /> Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <span className="text-xs font-bold text-sky-500 dark:text-sky-300">
          Câu {currentIndex + 1} / {eligibleWords.length}
        </span>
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

      {/* Audio Play Center Card */}
      <div className="text-center py-8 px-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-4">
        <button
          type="button"
          onClick={() => pronounceWord(currentWord, "us")}
          className="w-20 h-20 mx-auto rounded-3xl bg-sky-500 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <Volume2 className="size-10" />
        </button>

        <div>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            Nhấp biểu tượng để nghe lại âm thanh
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Chọn từ tiếng Anh có cách phát âm khớp với âm thanh vừa nghe
          </p>
        </div>
      </div>

      {/* 4 English Word Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {options.map((opt) => {
          const isSelected = pickedId === opt.id;
          const isAnswered = pickedId !== null;

          let btnClass =
            "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-sky-950/20 text-slate-800 dark:text-slate-200";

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
              onClick={() => handleSelect(opt)}
              className={`p-4 min-h-[64px] rounded-2xl border-2 text-center font-bold text-base sm:text-lg transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer select-none active:scale-98 ${btnClass}`}
            >
              <span className="flex-1 text-center">{opt.headword}</span>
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
