"use client";

import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Play,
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

const GAME_DURATION = 60; // 60 seconds
const ACTIVE_PAIR_COUNT = 5; // 5 pairs continuously on screen
const MAX_LIVES = 5;
const LOCAL_STORAGE_BEST_KEY = "lingoarena_speed_matching_best";

interface CardItem {
  uid: string; // unique card id
  wordId: string;
  text: string;
  wordObj: VocabWord;
}

function getMultiplier(combo: number): number {
  if (combo >= 12) return 3.0;
  if (combo >= 9) return 2.5;
  if (combo >= 6) return 2.0;
  if (combo >= 3) return 1.5;
  return 1.0;
}

export default function MatchingPairsGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && w.meaningVi),
    [words],
  );

  // Game Status: "ready" -> "playing" -> "ended"
  const [gameState, setGameState] = useState<"ready" | "playing" | "ended">("ready");
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);

  // Active items in Left (English) and Right (Vietnamese) columns
  const [leftCards, setLeftCards] = useState<CardItem[]>([]);
  const [rightCards, setRightCards] = useState<CardItem[]>([]);

  // Selection state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState<{
    leftUid: string;
    rightUid: string;
    isCorrect: boolean;
  } | null>(null);

  // Performance stats
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);

  // High score tracking
  const [bestScore, setBestScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Pool management
  const poolRef = useRef<VocabWord[]>([]);
  const poolIndexRef = useRef<number>(0);

  // Stable onFinish ref
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  // Load personal best on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(LOCAL_STORAGE_BEST_KEY);
      if (saved) {
        setBestScore(parseInt(saved, 10) || 0);
      }
    }
  }, []);

  // Initialize pool & first set of 5 pairs
  const initializeGame = useCallback(() => {
    if (eligibleWords.length === 0) return;

    const shuffledPool = shuffleArray([...eligibleWords]);
    poolRef.current = shuffledPool;

    // Pick first ACTIVE_PAIR_COUNT words
    const initialBatch = shuffledPool.slice(0, ACTIVE_PAIR_COUNT);
    poolIndexRef.current = ACTIVE_PAIR_COUNT % shuffledPool.length;

    const initialLeft: CardItem[] = shuffleArray(
      initialBatch.map((w) => ({
        uid: `L-${w.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        wordId: w.id,
        text: w.headword,
        wordObj: w,
      })),
    );

    const initialRight: CardItem[] = shuffleArray(
      initialBatch.map((w) => ({
        uid: `R-${w.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        wordId: w.id,
        text: w.meaningVi,
        wordObj: w,
      })),
    );

    setLeftCards(initialLeft);
    setRightCards(initialRight);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setEvaluating(null);
    setTimeLeft(GAME_DURATION);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setWrongCount(0);
    setLives(MAX_LIVES);
    setIsNewRecord(false);
    hasFinishedRef.current = false;
  }, [eligibleWords]);

  // Start game handler
  const handleStartGame = () => {
    initializeGame();
    setGameState("playing");
  };

  // End game handler
  const handleEndGame = useCallback(
    (finalScore: number, finalCorrect: number, finalWrong: number) => {
      setGameState("ended");

      // Check record
      let currentBest = bestScore;
      if (finalScore > currentBest) {
        setIsNewRecord(true);
        currentBest = finalScore;
        setBestScore(finalScore);
        if (typeof window !== "undefined") {
          localStorage.setItem(LOCAL_STORAGE_BEST_KEY, finalScore.toString());
        }
      }

      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        const totalAttempts = finalCorrect + finalWrong;
        const accuracy = totalAttempts > 0 ? Math.round((finalCorrect / totalAttempts) * 100) : 0;
        onFinishRef.current({
          score: finalScore,
          accuracy,
          total: finalCorrect,
        });
      }
    },
    [bestScore],
  );

  // 60-Second Timer
  useEffect(() => {
    if (gameState !== "playing") return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleEndGame(score, correctCount, wrongCount);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, score, correctCount, wrongCount, handleEndGame]);

  // Check match when both sides are selected
  useEffect(() => {
    if (!selectedLeftId || !selectedRightId || evaluating || gameState !== "playing") {
      return;
    }

    const leftItem = leftCards.find((c) => c.uid === selectedLeftId);
    const rightItem = rightCards.find((c) => c.uid === selectedRightId);

    if (!leftItem || !rightItem) {
      setSelectedLeftId(null);
      setSelectedRightId(null);
      return;
    }

    const isMatch = leftItem.wordId === rightItem.wordId;
    setEvaluating({
      leftUid: leftItem.uid,
      rightUid: rightItem.uid,
      isCorrect: isMatch,
    });

    if (isMatch) {
      // 1. Success sound & pronunciation
      playSuccessSound();
      pronounceWord(leftItem.wordObj, "us");

      // 2. Score with combo multiplier
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      const mult = getMultiplier(nextCombo);
      const earned = Math.round(10 * mult);
      setScore((s) => s + earned);
      setCorrectCount((c) => c + 1);

      // 3. Continuous replenishment after 220ms
      setTimeout(() => {
        // Pick replacement word from pool
        const pool = poolRef.current;
        const nextWord = pool[poolIndexRef.current % pool.length];
        poolIndexRef.current = (poolIndexRef.current + 1) % pool.length;

        const newLeftCard: CardItem = {
          uid: `L-${nextWord.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          wordId: nextWord.id,
          text: nextWord.headword,
          wordObj: nextWord,
        };

        const newRightCard: CardItem = {
          uid: `R-${nextWord.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          wordId: nextWord.id,
          text: nextWord.meaningVi,
          wordObj: nextWord,
        };

        // Replace left item & shuffle slightly to prevent position memorization
        setLeftCards((prev) => {
          const filtered = prev.filter((c) => c.uid !== leftItem.uid);
          const randomIndex = Math.floor(Math.random() * (filtered.length + 1));
          const next = [...filtered];
          next.splice(randomIndex, 0, newLeftCard);
          return next;
        });

        // Replace right item at a random position
        setRightCards((prev) => {
          const filtered = prev.filter((c) => c.uid !== rightItem.uid);
          const randomIndex = Math.floor(Math.random() * (filtered.length + 1));
          const next = [...filtered];
          next.splice(randomIndex, 0, newRightCard);
          return next;
        });

        setSelectedLeftId(null);
        setSelectedRightId(null);
        setEvaluating(null);
      }, 220);
    } else {
      // Wrong match
      playErrorSound();
      setCombo(0); // Reset combo
      setWrongCount((w) => w + 1);

      const nextLives = lives - 1;
      setLives(nextLives);

      // Lock for 320ms with shake animation, then reset selection
      setTimeout(() => {
        setSelectedLeftId(null);
        setSelectedRightId(null);
        setEvaluating(null);

        if (nextLives <= 0) {
          handleEndGame(score, correctCount, wrongCount + 1);
        }
      }, 320);
    }
  }, [selectedLeftId, selectedRightId, leftCards, rightCards, evaluating, gameState, combo, lives, score, correctCount, wrongCount, handleEndGame]);

  // Click card handlers
  const handleSelectLeft = (uid: string) => {
    if (evaluating || gameState !== "playing") return;
    if (selectedLeftId === uid) {
      setSelectedLeftId(null); // Deselect
    } else {
      setSelectedLeftId(uid);
    }
  };

  const handleSelectRight = (uid: string) => {
    if (evaluating || gameState !== "playing") return;
    if (selectedRightId === uid) {
      setSelectedRightId(null); // Deselect
    } else {
      setSelectedRightId(uid);
    }
  };

  if (!eligibleWords.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-slate-500 bg-white/50 dark:bg-slate-900/50">
        <p className="font-semibold text-base">
          Bộ từ vựng này không có đủ từ thích hợp để chơi Nối Nghĩa Tốc Độ Cao.
        </p>
      </div>
    );
  }

  // Multiplier for current combo
  const multiplier = getMultiplier(combo);

  // Time warning styling (< 10 seconds)
  const isTimeCritical = timeLeft <= 10;

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden transition-all max-w-3xl mx-auto">
      {/* Top HUD Header: Timer, Combo, Hearts, Score */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Timer Badge */}
          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border font-black text-sm sm:text-base transition-all ${
                isTimeCritical
                  ? "bg-rose-500 text-white border-rose-600 shadow-lg shadow-rose-500/30 animate-pulse"
                  : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 shadow-xs"
              }`}
            >
              <Clock className={`size-4 sm:size-5 ${isTimeCritical ? "text-white animate-spin" : "text-teal-500"}`} />
              <span className="font-mono">{timeLeft}s</span>
            </div>

            {/* Lives System */}
            <div className="flex items-center gap-1 ml-1" title={`${lives} lượt nối sai còn lại`}>
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <Heart
                  key={i}
                  className={`size-3.5 sm:size-4 transition-all duration-200 ${
                    i < lives
                      ? "text-rose-500 fill-rose-500 scale-100"
                      : "text-slate-300 dark:text-slate-700 scale-85 opacity-40"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Center: Combo Multiplier Banner */}
          <div className="flex items-center gap-1.5">
            {combo >= 2 ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-linear-to-r from-amber-500 to-orange-500 text-white font-black text-xs sm:text-sm shadow-md shadow-orange-500/25 animate-bounce">
                <Flame className="size-4 fill-white" />
                <span>COMBO x{multiplier.toFixed(1)}</span>
                <span className="text-[11px] opacity-80">({combo})</span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-slate-400">
                Nối {correctCount} cặp
              </span>
            )}
          </div>

          {/* Right: Score */}
          <div className="text-right">
            <span className="text-xs text-slate-400 font-medium block">Điểm số</span>
            <span className="text-lg sm:text-2xl font-black text-teal-600 dark:text-teal-400 font-mono">
              {score}
            </span>
          </div>
        </div>

        {/* Dynamic Timer Bar */}
        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 rounded-full ${
              isTimeCritical
                ? "bg-rose-500"
                : "bg-linear-to-r from-teal-500 via-emerald-500 to-amber-500"
            }`}
            style={{ width: `${(timeLeft / GAME_DURATION) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Play Area */}
      <div className="p-4 sm:p-8">
        {/* State: Ready Screen */}
        {gameState === "ready" && (
          <div className="py-10 px-4 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-3xl bg-linear-to-tr from-teal-500 to-emerald-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-teal-500/25">
              <Zap className="size-10 fill-white" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                Nối Nghĩa Tốc Độ Cao ⚡
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Trong <strong>60 giây</strong>, hãy nối càng nhiều cặp từ tiếng Anh và nghĩa tiếng Việt càng tốt. Các cặp mới sẽ <strong>liên tục trồi lên thay thế</strong>!
              </p>
            </div>

            {bestScore > 0 && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold shadow-xs">
                <Trophy className="size-4 text-amber-500" />
                <span>Kỷ lục hiện tại: <strong className="font-mono text-sm">{bestScore}</strong> điểm</span>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleStartGame}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-linear-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-base cursor-pointer shadow-xl shadow-teal-500/30 transition-all hover:scale-105 active:scale-95"
              >
                <Play className="size-5 fill-white" />
                <span>Bắt đầu thử thách 60s</span>
              </button>
            </div>
          </div>
        )}

        {/* State: Active Matching Board */}
        {gameState === "playing" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              <span>Cột Từ Tiếng Anh ({leftCards.length})</span>
              <span>Cột Nghĩa Tiếng Việt ({rightCards.length})</span>
            </div>

            {/* 2 Parallel Matching Columns */}
            <div className="grid grid-cols-2 gap-3 sm:gap-6">
              {/* Left Column (English Words) */}
              <div className="space-y-3">
                {leftCards.map((card) => {
                  const isSelected = selectedLeftId === card.uid;
                  const isEval = evaluating?.leftUid === card.uid;
                  const isSuccess = isEval && evaluating?.isCorrect;
                  const isWrong = isEval && !evaluating?.isCorrect;

                  return (
                    <button
                      key={card.uid}
                      type="button"
                      disabled={evaluating !== null}
                      onClick={() => handleSelectLeft(card.uid)}
                      className={`w-full min-h-[64px] sm:min-h-[72px] px-4 py-3 rounded-2xl border-2 font-black text-sm sm:text-base flex items-center justify-between transition-all duration-150 cursor-pointer select-none active:scale-[0.98] ${
                        isSuccess
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 scale-102"
                          : isWrong
                            ? "border-rose-500 bg-rose-500 text-white shadow-lg shadow-rose-500/30 animate-shake"
                            : isSelected
                              ? "border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 ring-4 ring-teal-500/20 shadow-md scale-[1.02]"
                              : "border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-400 hover:bg-slate-50 dark:hover:bg-slate-750 shadow-xs"
                      }`}
                    >
                      <span className="truncate pr-1">{card.text}</span>
                      {isSelected && !evaluating && (
                        <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0 animate-ping" />
                      )}
                      {isSuccess && <Check className="size-5 shrink-0 stroke-[3]" />}
                      {isWrong && <X className="size-5 shrink-0 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              {/* Right Column (Vietnamese Meanings) */}
              <div className="space-y-3">
                {rightCards.map((card) => {
                  const isSelected = selectedRightId === card.uid;
                  const isEval = evaluating?.rightUid === card.uid;
                  const isSuccess = isEval && evaluating?.isCorrect;
                  const isWrong = isEval && !evaluating?.isCorrect;

                  return (
                    <button
                      key={card.uid}
                      type="button"
                      disabled={evaluating !== null}
                      onClick={() => handleSelectRight(card.uid)}
                      className={`w-full min-h-[64px] sm:min-h-[72px] px-4 py-3 rounded-2xl border-2 font-bold text-xs sm:text-sm flex items-center justify-between transition-all duration-150 cursor-pointer select-none active:scale-[0.98] text-left ${
                        isSuccess
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 scale-102"
                          : isWrong
                            ? "border-rose-500 bg-rose-500 text-white shadow-lg shadow-rose-500/30 animate-shake"
                            : isSelected
                              ? "border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 ring-4 ring-teal-500/20 shadow-md scale-[1.02]"
                              : "border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-teal-400 hover:bg-slate-50 dark:hover:bg-slate-750 shadow-xs"
                      }`}
                    >
                      <span className="line-clamp-2 pr-1">{card.text}</span>
                      {isSelected && !evaluating && (
                        <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0 animate-ping" />
                      )}
                      {isSuccess && <Check className="size-5 shrink-0 stroke-[3]" />}
                      {isWrong && <X className="size-5 shrink-0 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-center text-xs text-slate-400 pt-2 font-medium">
              💡 Chạm 1 từ tiếng Anh và 1 nghĩa tương ứng để nối. Nối đúng liên tiếp để nhân điểm!
            </p>
          </div>
        )}

        {/* State: Ended Summary Screen */}
        {gameState === "ended" && (
          <div className="py-6 px-2 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-3xl bg-linear-to-tr from-teal-500 to-emerald-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-teal-500/30">
              {isNewRecord ? <Trophy className="size-10" /> : <Award className="size-10" />}
            </div>

            <div className="space-y-1.5">
              {isNewRecord && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-white shadow-md shadow-amber-500/30 animate-bounce">
                  <Sparkles className="size-3.5" /> KỶ LỤC MỚI!
                </span>
              )}
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {lives <= 0 ? "Hết Trái Tim Cơ Hội!" : "Hết Giờ! Hoàn Thành Xuất Sắc"}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {lives <= 0
                  ? "Bạn đã nối nhầm 5 lần trong lượt thi đấu này."
                  : "Tốc độ quét mắt và phản xạ ghép cặp của bạn thật ấn tượng!"}
              </p>
            </div>

            {/* 4 Metric Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto py-2">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">Tổng điểm</span>
                <strong className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 font-mono">
                  {score}
                </strong>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">Cặp đúng</span>
                <strong className="text-xl sm:text-2xl font-black text-emerald-600 font-mono">
                  {correctCount}
                </strong>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">Combo cao nhất</span>
                <strong className="text-xl sm:text-2xl font-black text-amber-500 font-mono">
                  {maxCombo}x
                </strong>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">Tốc độ</span>
                <strong className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {correctCount > 0 ? (GAME_DURATION / correctCount).toFixed(1) : "0"}s
                </strong>
                <span className="text-[10px] text-slate-400 block">/ cặp</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleStartGame}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-linear-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-teal-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <RotateCcw className="size-4" />
                <span>Thử lại ngay (60s)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
