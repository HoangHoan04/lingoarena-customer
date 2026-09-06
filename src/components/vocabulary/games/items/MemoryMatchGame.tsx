"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  CheckCircle2,
  Eye,
  Heart,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

interface MemoryCard {
  id: string; // unique card id e.g. "w-1" or "m-1"
  wordId: string;
  text: string;
  kind: "headword" | "meaning";
  wordObj: VocabWord;
}

const MAX_LIVES = 6;
const PREVIEW_DURATION = 10; // 10 seconds preview

export default function MemoryMatchGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && w.meaningVi).slice(0, 8),
    [words],
  );

  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedWordIds, setMatchedWordIds] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isLocked, setIsLocked] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // 10s Preview state
  const [isPreviewing, setIsPreviewing] = useState(true);
  const [previewTimer, setPreviewTimer] = useState(PREVIEW_DURATION);

  // Initialize and shuffle 2x cards
  const initGame = () => {
    if (!eligibleWords.length) return;

    const list: MemoryCard[] = [];
    eligibleWords.forEach((wordObj) => {
      list.push({
        id: `w-${wordObj.id}`,
        wordId: wordObj.id,
        text: wordObj.headword,
        kind: "headword",
        wordObj,
      });
      list.push({
        id: `m-${wordObj.id}`,
        wordId: wordObj.id,
        text: wordObj.meaningVi,
        kind: "meaning",
        wordObj,
      });
    });

    setCards(shuffleArray(list));
    setFlippedIds([]);
    setMatchedWordIds(new Set());
    setMoves(0);
    setScore(0);
    setLives(MAX_LIVES);
    setIsLocked(false);
    setIsGameOver(false);
    setIsPreviewing(true);
    setPreviewTimer(PREVIEW_DURATION);
  };

  useEffect(() => {
    initGame();
  }, [eligibleWords]);

  // 10-Second Countdown Effect
  useEffect(() => {
    if (!isPreviewing) return;

    const interval = setInterval(() => {
      setPreviewTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsPreviewing(false);
          playSuccessSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPreviewing]);

  const handleStartImmediately = () => {
    setIsPreviewing(false);
    setPreviewTimer(0);
    playSuccessSound();
  };

  const handleCardClick = (card: MemoryCard) => {
    if (
      isPreviewing ||
      isGameOver ||
      isLocked ||
      matchedWordIds.has(card.wordId) ||
      flippedIds.includes(card.id) ||
      flippedIds.length >= 2
    ) {
      return;
    }

    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = cards.find((c) => c.id === nextFlipped[0]);
      const secondCard = card;

      if (firstCard && firstCard.wordId === secondCard.wordId) {
        // Match!
        const nextMatched = new Set(matchedWordIds).add(card.wordId);
        setMatchedWordIds(nextMatched);
        setFlippedIds([]);
        playResultFeedback(card.wordObj, true);
        const bonus = 100 + lives * 20;
        setScore((s) => s + bonus);

        if (nextMatched.size === eligibleWords.length && onFinish) {
          onFinish({
            score: score + bonus,
            accuracy: Math.max(50, Math.round((eligibleWords.length / (moves + 1)) * 100)),
            total: eligibleWords.length,
          });
        }
      } else {
        // Mismatch: deduct 1 heart
        setIsLocked(true);
        playErrorSound();
        const nextLives = lives - 1;
        setLives(nextLives);

        if (nextLives <= 0) {
          // Out of lives -> Game Over
          setTimeout(() => {
            setFlippedIds([]);
            setIsLocked(false);
            setIsGameOver(true);
            if (onFinish) {
              onFinish({
                score,
                accuracy: Math.round((matchedWordIds.size / eligibleWords.length) * 100),
                total: eligibleWords.length,
              });
            }
          }, 850);
        } else {
          setTimeout(() => {
            setFlippedIds([]);
            setIsLocked(false);
          }, 850);
        }
      }
    }
  };

  if (!eligibleWords.length) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Memory Match.
      </div>
    );
  }

  const isCompleted = matchedWordIds.size === eligibleWords.length && eligibleWords.length > 0;

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xl space-y-6">
      {/* Header HUD: Matches, Lives Hearts, Score */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-pink-500">
            Ghép đúng: {matchedWordIds.size} / {eligibleWords.length} cặp
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="text-xs font-bold text-slate-500">
            Lượt thử: <strong>{moves}</strong>
          </span>
        </div>

        {/* Hearts / Lives indicator */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400">Trái tim:</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: MAX_LIVES }).map((_, i) => {
              const hasLife = i < lives;
              return (
                <Heart
                  key={i}
                  className={`size-4 sm:size-5 transition-all duration-300 ${
                    hasLife
                      ? "text-rose-500 fill-rose-500 scale-100 drop-shadow-xs"
                      : "text-slate-300 dark:text-slate-700 scale-90"
                  }`}
                />
              );
            })}
          </div>

          <div className="ml-3 pl-3 border-l border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">
            Điểm: <strong className="text-primary">{score}</strong>
          </div>
        </div>
      </div>

      {/* 10s Preview Announcement Banner */}
      {isPreviewing && (
        <div className="p-4 sm:p-5 rounded-3xl bg-linear-to-r from-amber-500/15 via-pink-500/15 to-purple-500/15 border-2 border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black text-lg shadow-md shadow-amber-500/20 animate-pulse">
              <Eye className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Giai đoạn ghi nhớ mặt thẻ
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-black">
                  {previewTimer}s
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5">
                Quan sát và ghi nhớ vị trí các cặp từ trước khi thẻ tự động úp xuống!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartImmediately}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-black shadow-md shadow-primary/20 cursor-pointer transition-transform hover:scale-102 shrink-0"
          >
            <Play className="size-3.5 fill-current" />
            <span>Bắt đầu ngay</span>
          </button>
        </div>
      )}

      {/* Out of Lives (Game Over) Banner */}
      {isGameOver && (
        <div className="p-6 rounded-3xl bg-linear-to-r from-rose-600 to-red-700 text-white shadow-xl text-center space-y-3 animate-in zoom-in-95 duration-300">
          <Skull className="size-12 mx-auto text-rose-200" />
          <h3 className="text-2xl font-black">Hết Trái Tim Cơ Hội!</h3>
          <p className="text-xs sm:text-sm text-rose-100">
            Bạn đã dùng hết {MAX_LIVES} lượt đoán sai. Bạn ghép được {matchedWordIds.size} / {eligibleWords.length} cặp.
          </p>
          <button
            type="button"
            onClick={initGame}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-rose-800 text-xs font-black shadow-md hover:bg-slate-100 cursor-pointer transition-transform hover:scale-102"
          >
            <RotateCcw className="size-4" /> Thử lại với 10s ghi nhớ mới
          </button>
        </div>
      )}

      {/* Memory Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 py-2">
        {cards.map((card) => {
          const isFlipped =
            isPreviewing || flippedIds.includes(card.id) || matchedWordIds.has(card.wordId);
          const isMatched = matchedWordIds.has(card.wordId);

          return (
            <button
              key={card.id}
              type="button"
              disabled={isPreviewing || isMatched || isLocked || isGameOver}
              onClick={() => handleCardClick(card)}
              className={`h-24 sm:h-28 rounded-2xl sm:rounded-3xl p-3 flex flex-col items-center justify-center text-center font-bold text-xs sm:text-sm border-2 transition-all duration-300 select-none cursor-pointer ${
                isMatched
                  ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 opacity-70 shadow-2xs scale-98"
                  : isFlipped
                    ? isPreviewing
                      ? "border-amber-400/80 bg-amber-50/70 dark:bg-amber-950/30 text-slate-800 dark:text-slate-100 shadow-sm"
                      : "border-primary bg-primary/10 text-primary dark:text-[#7b9bee] shadow-md scale-102"
                    : "border-slate-200/90 dark:border-slate-800 bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 hover:border-pink-400 hover:scale-102 shadow-2xs"
              }`}
            >
              {isFlipped ? (
                <div className="space-y-1">
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                      card.kind === "headword"
                        ? "bg-primary/20 text-primary"
                        : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {card.kind === "headword" ? "Từ vựng" : "Nghĩa"}
                  </span>
                  <p className="line-clamp-2 font-black text-slate-900 dark:text-white">
                    {card.text}
                  </p>
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-300/40 dark:bg-slate-700/50 flex items-center justify-center font-black text-slate-400">
                  ?
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
