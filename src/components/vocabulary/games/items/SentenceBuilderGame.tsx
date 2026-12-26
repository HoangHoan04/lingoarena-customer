"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import { CheckCircle2, Delete, Heart, Lightbulb, RotateCcw, Shuffle, Skull, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

interface WordToken {
  id: number;
  text: string;
  used: boolean;
}

const MAX_LIVES = 5;

export default function SentenceBuilderGame({ words, onFinish, onAnswer }: GameProps) {
  const eligibleWords = useMemo(
    () =>
      words.filter(
        (w) =>
          w.exampleEn &&
          w.exampleEn.trim().split(" ").length >= 4 &&
          w.exampleEn.trim().split(" ").length <= 12,
      ),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [tokensPool, setTokensPool] = useState<WordToken[]>([]);
  const [placedTokens, setPlacedTokens] = useState<WordToken[]>([]);
  const [isSolved, setIsSolved] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  const targetSentenceWords = useMemo(() => {
    if (!currentWord?.exampleEn) return [];
    return currentWord.exampleEn.trim().split(/\s+/);
  }, [currentWord]);

  useEffect(() => {
    if (!targetSentenceWords.length) return;

    const initialTokens: WordToken[] = targetSentenceWords.map((word, idx) => ({
      id: idx,
      text: word,
      used: false,
    }));

    setTokensPool(shuffleArray(initialTokens));
    setPlacedTokens([]);
    setIsSolved(false);
    setIsWrong(false);
  }, [currentIndex, targetSentenceWords]);

  const handlePlaceToken = (token: WordToken) => {
    if (token.used || isSolved || isGameOver) return;

    const nextPlaced = [...placedTokens, token];
    setPlacedTokens(nextPlaced);
    setTokensPool((pool) =>
      pool.map((t) => (t.id === token.id ? { ...t, used: true } : t)),
    );

    // If all tokens placed, check sentence match
    if (nextPlaced.length === targetSentenceWords.length) {
      const builtSentence = nextPlaced.map((t) => t.text).join(" ");
      const targetSentence = targetSentenceWords.join(" ");

      if (builtSentence === targetSentence) {
        setIsSolved(true);
        playResultFeedback(currentWord, true);
        onAnswer?.(currentWord, true);
        const points = 150 + streak * 30;
        setScore((s) => s + points);
        setStreak((s) => s + 1);
      } else {
        setIsWrong(true);
        playErrorSound();
        onAnswer?.(currentWord, false);
        setStreak(0);
        const nextLives = lives - 1;
        setLives(nextLives);
        if (nextLives <= 0) {
          setIsGameOver(true);
          if (onFinish) {
            onFinish({
              score,
              accuracy: Math.round(((currentIndex) / Math.max(eligibleWords.length, 1)) * 100),
              total: eligibleWords.length,
            });
          }
        }
        setTimeout(() => setIsWrong(false), 600);
      }
    }
  };

  const handleRecallToken = (index: number) => {
    if (isSolved || isGameOver) return;
    const recalled = placedTokens[index];
    if (!recalled) return;

    setPlacedTokens((prev) => prev.filter((_, i) => i !== index));
    setTokensPool((pool) =>
      pool.map((t) => (t.id === recalled.id ? { ...t, used: false } : t)),
    );
    setIsWrong(false);
  };

  const handleReset = () => {
    if (isSolved || isGameOver) return;
    setPlacedTokens([]);
    setTokensPool((pool) => pool.map((t) => ({ ...t, used: false })));
    setIsWrong(false);
  };

  const handleNextSentence = () => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((i) => i + 1);
    } else if (onFinish) {
      onFinish({
        score,
        accuracy: 100,
        total: eligibleWords.length,
      });
    }
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ câu ví dụ để chơi Sentence Builder.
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
          Bạn đã ghép sai thứ tự câu {MAX_LIVES} lần. Hãy quan sát kỹ cấu trúc câu và thử lại nhé!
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
              setPlacedTokens([]);
              setIsSolved(false);
              setIsWrong(false);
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
        <span className="text-xs font-bold text-emerald-500 dark:text-emerald-300">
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

      {/* Target Vietnamese Meaning Clue */}
      <div className="text-center py-6 px-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2">
        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
          Nghĩa câu tiếng Việt cần tạo:
        </span>
        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          &ldquo;{currentWord.exampleVi || currentWord.meaningVi}&rdquo;
        </h3>
        <p className="text-xs text-slate-400">
          Từ khóa chính: <strong className="text-primary">{currentWord.headword}</strong> ({currentWord.meaningVi})
        </p>
      </div>

      {/* Sentence Building Tray (Answer Zone) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400 px-2">
          <span>Khay ghép câu (nhấp từ để gỡ):</span>
          {placedTokens.length > 0 && !isSolved && (
            <button
              type="button"
              onClick={handleReset}
              className="text-rose-500 dark:text-rose-300 hover:underline cursor-pointer font-bold inline-flex items-center gap-1"
            >
              <Delete className="size-3" /> Làm lại khay
            </button>
          )}
        </div>

        <div
          className={`flex flex-wrap gap-2.5 p-4 sm:p-5 rounded-3xl border-2 min-h-[90px] items-center transition-all ${
            isSolved
              ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30"
              : isWrong
                ? "border-rose-400 bg-rose-50/70 dark:bg-rose-950/30 animate-shake"
                : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/20"
          }`}
        >
          {placedTokens.length === 0 ? (
            <span className="text-xs sm:text-sm text-slate-400 italic mx-auto">
              Chạm vào các khối từ bên dưới để xếp thành câu hoàn chỉnh...
            </span>
          ) : (
            placedTokens.map((token, idx) => (
              <button
                key={`${token.id}-${idx}`}
                type="button"
                disabled={isSolved}
                onClick={() => handleRecallToken(idx)}
                className={`px-3.5 py-2 rounded-2xl font-bold text-sm sm:text-base border-2 transition-all cursor-pointer select-none active:scale-95 ${
                  isSolved
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-primary bg-white dark:bg-slate-800 text-primary dark:text-[#7b9bee] hover:border-rose-400 hover:text-rose-500"
                }`}
              >
                {token.text}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Scrambled Tokens Pool */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-400 text-center">
          Ngân hàng khối từ:
        </p>
        <div className="flex flex-wrap gap-2.5 justify-center py-2">
          {tokensPool.map((token) => (
            <button
              key={token.id}
              type="button"
              disabled={token.used || isSolved}
              onClick={() => handlePlaceToken(token)}
              className={`px-4 py-2.5 rounded-2xl font-bold text-sm sm:text-base border-2 transition-all duration-150 select-none active:scale-95 ${
                token.used
                  ? "border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 text-transparent opacity-20 cursor-default"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 cursor-pointer"
              }`}
            >
              {token.used ? "" : token.text}
            </button>
          ))}
        </div>
      </div>

      {/* Victory / Next Action */}
      {isSolved && (
        <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-6 text-emerald-500 dark:text-emerald-300 shrink-0" />
            <div>
              <p className="text-sm font-bold">Ngữ pháp chính xác tuyệt vời!</p>
              <p className="text-xs font-semibold">
                {currentWord.exampleEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextSentence}
            className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-on-brand text-xs font-bold cursor-pointer transition-transform hover:scale-102 shrink-0"
          >
            {currentIndex + 1 < eligibleWords.length ? "Câu tiếp theo →" : "Xem kết quả"}
          </button>
        </div>
      )}
    </div>
  );
}
