"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playSuccessSound } from "@/lib/sound";
import { formatIpa, wordImageUrl } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  HelpCircle,
  Rotate3D,
  RotateCcw,
  Sparkles,
  Star,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

const SESSION_CARD_LIMIT = 15;

const POS_LABELS: Record<string, string> = {
  verb: "Động từ (v)",
  noun: "Danh từ (n)",
  adjective: "Tính từ (adj)",
  adverb: "Trạng từ (adv)",
  preposition: "Giới từ (prep)",
  conjunction: "Liên từ (conj)",
  phrase: "Cụm từ",
  idiom: "Thành ngữ",
};

function formatPartOfSpeech(pos?: string): string {
  if (!pos) return "Từ vựng";
  const lower = pos.toLowerCase().trim();
  return POS_LABELS[lower] || pos;
}

interface SwipedRecord {
  word: VocabWord;
  status: "known" | "unknown" | "starred";
}

export default function FlashcardSwipeGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && (w.meaningVi || w.definitionEn)),
    [words],
  );

  // Active batch of words for this session
  const [deckQueue, setDeckQueue] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showFlipTip, setShowFlipTip] = useState(false);

  // Swipe history for stats and undo
  const [history, setHistory] = useState<SwipedRecord[]>([]);

  // Drag interaction states
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Flying out animation state
  const [flyingDirection, setFlyingDirection] = useState<"left" | "right" | "up" | null>(null);

  // Session completed flag
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  // Initialize deck queue on load or words change
  useEffect(() => {
    if (eligibleWords.length > 0) {
      const selected = shuffleArray(eligibleWords).slice(0, SESSION_CARD_LIMIT);
      setDeckQueue(selected);
      setCurrentIndex(0);
      setIsFlipped(false);
      setHistory([]);
      setIsSessionComplete(false);
      hasFinishedRef.current = false;
    }
  }, [eligibleWords]);

  const currentWord = deckQueue[currentIndex];
  const nextWord = deckQueue[currentIndex + 1];
  const thirdWord = deckQueue[currentIndex + 2];

  // Stats
  const knownCount = useMemo(
    () => history.filter((h) => h.status === "known").length,
    [history],
  );
  const unknownCount = useMemo(
    () => history.filter((h) => h.status === "unknown").length,
    [history],
  );
  const starredCount = useMemo(
    () => history.filter((h) => h.status === "starred").length,
    [history],
  );

  // Handle Swipe Action
  const executeSwipe = useCallback(
    (direction: "left" | "right" | "up") => {
      if (!currentWord || flyingDirection || isSessionComplete) return;

      // Constraint: enforce flipping card before swiping so user doesn't blindly guess
      if (!isFlipped) {
        setIsFlipped(true);
        setShowFlipTip(true);
        setTimeout(() => setShowFlipTip(false), 2200);
        return;
      }

      setFlyingDirection(direction);

      let status: "known" | "unknown" | "starred" = "unknown";
      if (direction === "right") {
        status = "known";
        playSuccessSound();
      } else if (direction === "left") {
        status = "unknown";
        playErrorSound();
      } else if (direction === "up") {
        status = "starred";
        playSuccessSound();
      }

      const newHistory: SwipedRecord[] = [
        ...history,
        { word: currentWord, status },
      ];
      setHistory(newHistory);

      setTimeout(() => {
        setFlyingDirection(null);
        setDragOffset({ x: 0, y: 0 });
        setIsFlipped(false);

        if (currentIndex + 1 < deckQueue.length) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          // Completed all cards in session!
          setIsSessionComplete(true);
          const totalCards = deckQueue.length;
          const knownFinal = newHistory.filter((h) => h.status === "known").length;
          const accuracy = Math.round((knownFinal / totalCards) * 100);
          const score = knownFinal * 100 + newHistory.filter((h) => h.status === "starred").length * 50;

          if (onFinishRef.current && !hasFinishedRef.current) {
            hasFinishedRef.current = true;
            onFinishRef.current({
              score,
              accuracy,
              total: totalCards,
            });
          }
        }
      }, 280);
    },
    [currentWord, flyingDirection, isSessionComplete, isFlipped, history, currentIndex, deckQueue.length],
  );

  // Undo Last Swipe
  const handleUndo = useCallback(() => {
    if (currentIndex === 0 || history.length === 0 || flyingDirection) return;

    const previousRecord = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentIndex((prev) => prev - 1);
    setIsFlipped(true);
    setDragOffset({ x: 0, y: 0 });
    setIsSessionComplete(false);
  }, [currentIndex, history, flyingDirection]);

  // Restart session with ONLY forgotten and starred words
  const handleReviewWeakWords = () => {
    const weakWords = history
      .filter((h) => h.status === "unknown" || h.status === "starred")
      .map((h) => h.word);

    if (weakWords.length === 0) return;

    setDeckQueue(shuffleArray(weakWords));
    setCurrentIndex(0);
    setIsFlipped(false);
    setHistory([]);
    setIsSessionComplete(false);
    hasFinishedRef.current = false;
  };

  // Restart a brand new random batch session
  const handleStartNewSession = () => {
    const selected = shuffleArray(eligibleWords).slice(0, SESSION_CARD_LIMIT);
    setDeckQueue(selected);
    setCurrentIndex(0);
    setIsFlipped(false);
    setHistory([]);
    setIsSessionComplete(false);
    hasFinishedRef.current = false;
  };

  // Pointer drag event handlers for authentic swipe gesture
  const handlePointerDown = (e: React.PointerEvent) => {
    if (flyingDirection || isSessionComplete) return;

    // Do NOT capture or initiate drag if user clicked an interactive control (like audio button)
    const target = e.target as HTMLElement | null;
    if (
      target?.closest("button") ||
      target?.closest("[data-no-drag]") ||
      target?.closest("a")
    ) {
      return;
    }

    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    const dx = dragOffset.x;
    const dy = dragOffset.y;
    dragStartRef.current = null;

    const dragThreshold = 90;

    // Check tap vs drag
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      // It's a tap -> flip card!
      setIsFlipped((f) => !f);
      return;
    }

    if (dx > dragThreshold) {
      executeSwipe("right");
    } else if (dx < -dragThreshold) {
      executeSwipe("left");
    } else if (dy < -dragThreshold && Math.abs(dx) < 70) {
      executeSwipe("up");
    } else {
      // Snap back smoothly
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const handlePointerCancel = () => {
    setIsDragging(false);
    dragStartRef.current = null;
    setDragOffset({ x: 0, y: 0 });
  };

  // Keyboard Shortcuts:
  // Space/Enter: Flip
  // Left Arrow / A: Unknown (Left)
  // Right Arrow / D: Known (Right)
  // Up Arrow / W / S: Starred (Up)
  // Backspace / Z: Undo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSessionComplete) return;

      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        e.preventDefault();
        executeSwipe("left");
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        e.preventDefault();
        executeSwipe("right");
      } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "w" || e.key.toLowerCase() === "s") {
        e.preventDefault();
        executeSwipe("up");
      } else if (e.key === "Backspace" || e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSessionComplete, executeSwipe, handleUndo]);

  if (!eligibleWords.length || deckQueue.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-slate-500 bg-white/50 dark:bg-slate-900/50">
        <BookOpen className="size-12 mx-auto mb-3 text-slate-400" />
        <p className="font-semibold text-base">
          Bộ từ vựng này không có đủ từ thích hợp để tạo phiên Flashcard Swipe.
        </p>
      </div>
    );
  }

  // Calculate rotation and opacity badges during drag
  const dragX = dragOffset.x;
  const dragY = dragOffset.y;
  const rotationDeg = isDragging ? (dragX / 300) * 16 : 0;

  // Stamp Badge opacities
  const rightOpacity = Math.min(1, Math.max(0, (dragX - 25) / 80));
  const leftOpacity = Math.min(1, Math.max(0, (-dragX - 25) / 80));
  const upOpacity = Math.min(1, Math.max(0, (-dragY - 35) / 75)) * (Math.abs(dragX) < 60 ? 1 : 0);

  // Session Summary Screen
  if (isSessionComplete) {
    const accuracy = Math.round((knownCount / deckQueue.length) * 100);

    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200 max-w-xl mx-auto text-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-violet-500 to-indigo-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/30">
          <Sparkles className="size-10" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Hoàn Thành Phiên Ôn Tập! 🎉
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Dữ liệu tự đánh giá đã được ghi nhận để tối ưu hóa chu kỳ lặp lại SRS cho bạn.
          </p>
        </div>

        {/* 3 Metric Summary Badges */}
        <div className="grid grid-cols-3 gap-3 py-2">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
              Đã nhớ
            </span>
            <strong className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {knownCount}
            </strong>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-300 block">
              Chưa thuộc
            </span>
            <strong className="text-2xl font-black text-rose-600 dark:text-rose-400">
              {unknownCount}
            </strong>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-300 block">
              Cần ôn kỹ
            </span>
            <strong className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {starredCount}
            </strong>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs font-bold">
          <span className="text-slate-500">Tỷ lệ thuộc bài:</span>
          <span className="text-base font-black text-primary">{accuracy}%</span>
        </div>

        {/* Review Weak Words Breakdown */}
        {unknownCount + starredCount > 0 && (
          <div className="text-left space-y-2 max-h-48 overflow-y-auto pr-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Từ cần củng cố ({unknownCount + starredCount}):
            </p>
            <div className="space-y-1.5">
              {history
                .filter((h) => h.status === "unknown" || h.status === "starred")
                .map(({ word, status }) => (
                  <div
                    key={word.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-xs shadow-2xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          status === "unknown" ? "bg-rose-500" : "bg-amber-500"
                        }`}
                      />
                      <strong className="font-bold text-slate-800 dark:text-slate-100">
                        {word.headword}
                      </strong>
                      <span className="text-slate-400 font-mono hidden sm:inline">
                        [{formatIpa(word)}]
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-600 dark:text-slate-300 font-medium truncate max-w-[140px] sm:max-w-[200px]">
                        {word.meaningVi}
                      </span>
                      <VocabAudioButton word={word} compact />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {unknownCount + starredCount > 0 && (
            <button
              type="button"
              onClick={handleReviewWeakWords}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-rose-500/25 transition-all hover:scale-105 active:scale-95"
            >
              <RotateCcw className="size-4" />
              <span>Ôn lại ngay {unknownCount + starredCount} từ này</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleStartNewSession}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm cursor-pointer border border-slate-200 dark:border-slate-700 transition-all hover:scale-105 active:scale-95"
          >
            <Sparkles className="size-4 text-violet-500" />
            <span>Phiên mới (15 từ ngẫu nhiên)</span>
          </button>
        </div>
      </div>
    );
  }

  const wordImage = currentWord ? wordImageUrl(currentWord) : "";
  const ipa = currentWord ? formatIpa(currentWord) : "";

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden transition-all max-w-xl mx-auto">
      {/* Top Header & Session Progress */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
              Thẻ {currentIndex + 1} / {deckQueue.length}
            </span>
            <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
              Ôn tập SRS
            </span>
          </div>

          {/* Quick Counter Badges */}
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60"
              title="Chưa thuộc (Quẹt Trái)"
            >
              <X className="size-3 stroke-[3]" />
              {unknownCount}
            </span>

            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60"
              title="Cần ôn kỹ (Quẹt Lên)"
            >
              <Star className="size-3 fill-amber-500 text-amber-500" />
              {starredCount}
            </span>

            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60"
              title="Đã nhớ (Quẹt Phải)"
            >
              <Check className="size-3 stroke-[3]" />
              {knownCount}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-500 transition-all duration-300 rounded-full"
            style={{ width: `${((currentIndex) / deckQueue.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Swipeable Card Stack Area */}
      <div className="relative p-5 sm:p-8 flex flex-col items-center justify-center min-h-[440px] select-none touch-none overflow-hidden">
        {/* Flip Tip Notification Banner (enforcing flip before swipe) */}
        {showFlipTip && (
          <div className="absolute top-2 z-30 px-4 py-2 rounded-2xl bg-indigo-600 text-white text-xs font-bold shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 flex items-center gap-2">
            <Sparkles className="size-4 text-amber-300" />
            <span>Đã lật thẻ! Hãy kiểm tra nghĩa trước khi đánh giá nhé.</span>
          </div>
        )}

        {/* Stacked Card 3 (Bottom) */}
        {thirdWord && (
          <div
            className="absolute w-[90%] max-w-sm h-88 rounded-3xl bg-slate-100 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/40 shadow-sm pointer-events-none transition-all duration-300"
            style={{
              transform: "translateY(24px) scale(0.90)",
              opacity: 0.35,
              zIndex: 1,
            }}
          />
        )}

        {/* Stacked Card 2 (Middle) */}
        {nextWord && (
          <div
            className="absolute w-[94%] max-w-sm h-88 rounded-3xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 shadow-md pointer-events-none transition-all duration-300"
            style={{
              transform: isDragging
                ? `translateY(${12 - Math.min(12, Math.abs(dragX) / 10)}px) scale(${0.95 + Math.min(0.05, Math.abs(dragX) / 2000)})`
                : "translateY(12px) scale(0.95)",
              opacity: 0.7,
              zIndex: 2,
            }}
          />
        )}

        {/* Stacked Card 1 (Top Active Swipeable Card) with 3D Flip */}
        {currentWord && (
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            className={`relative w-full max-w-sm h-92 cursor-grab active:cursor-grabbing select-none [perspective:1200px] z-10 ${
              flyingDirection === "right"
                ? "translate-x-[550px] rotate-25 opacity-0 duration-300 transition-all"
                : flyingDirection === "left"
                  ? "-translate-x-[550px] -rotate-25 opacity-0 duration-300 transition-all"
                  : flyingDirection === "up"
                    ? "-translate-y-[550px] opacity-0 duration-300 transition-all"
                    : isDragging
                      ? "transition-none"
                      : "transition-transform duration-200 ease-out"
            }`}
            style={{
              transform: flyingDirection
                ? undefined
                : `translate3d(${dragX}px, ${dragY}px, 0) rotate(${rotationDeg}deg)`,
            }}
          >
            {/* 3D Flipping Card Container */}
            <div
              className="relative w-full h-full [transform-style:preserve-3d] transition-transform duration-500 ease-out rounded-3xl"
              style={{
                transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* ==================== FRONT FACE ==================== */}
              <div
                className="absolute inset-0 w-full h-full rounded-3xl p-6 sm:p-7 border-2 border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-800 flex flex-col justify-between items-center text-center shadow-2xl [backface-visibility:hidden] [WebkitBackfaceVisibility:hidden] overflow-hidden"
              >
                {/* Front Tinder Stamps */}
                <div
                  className="absolute top-6 left-6 z-20 pointer-events-none px-3 py-1.5 rounded-xl border-4 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-black text-lg tracking-wider uppercase -rotate-12 bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: rightOpacity }}
                >
                  ĐÃ NHỚ ✓
                </div>
                <div
                  className="absolute top-6 right-6 z-20 pointer-events-none px-3 py-1.5 rounded-xl border-4 border-rose-500 text-rose-600 dark:text-rose-400 font-black text-lg tracking-wider uppercase rotate-12 bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: leftOpacity }}
                >
                  CHƯA THUỘC ✗
                </div>
                <div
                  className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1.5 rounded-xl border-4 border-amber-500 text-amber-600 dark:text-amber-400 font-black text-base tracking-wider uppercase bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: upOpacity }}
                >
                  CẦN ÔN KỸ ⭐
                </div>

                {/* Top Bar on Front */}
                <div className="w-full flex items-center justify-between text-xs text-slate-400">
                  <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300">
                    {formatPartOfSpeech(currentWord.partOfSpeech)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-400 animate-pulse">
                    <Rotate3D className="size-3.5" />
                    Chạm để lật xem nghĩa
                  </span>
                </div>

                {/* Front Content */}
                <div className="space-y-3.5 my-auto w-full px-2">
                  {wordImage && (
                    <div className="relative w-20 h-20 mx-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
                      <Image
                        src={wordImage}
                        alt={currentWord.headword}
                        fill
                        sizes="80px"
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                      {currentWord.headword}
                    </h2>
                    {ipa && (
                      <p className="text-sm font-semibold font-mono text-slate-400">
                        /{ipa}/
                      </p>
                    )}
                  </div>

                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    data-no-drag
                    className="flex items-center justify-center gap-2 pt-1 relative z-30"
                  >
                    <VocabAudioButton word={currentWord} compact />
                  </div>
                </div>

                {/* Bottom Card Footer hint */}
                <div className="w-full flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>← Chưa thuộc</span>
                  <span className="font-bold text-violet-500">Space: Lật</span>
                  <span>Đã nhớ →</span>
                </div>
              </div>

              {/* ==================== BACK FACE ==================== */}
              <div
                className="absolute inset-0 w-full h-full rounded-3xl p-6 sm:p-7 border-2 border-violet-400/90 bg-gradient-to-b from-violet-50/80 via-white to-violet-50/40 dark:from-violet-950/40 dark:via-slate-900 dark:to-slate-900 flex flex-col justify-between items-center text-center shadow-2xl [backface-visibility:hidden] [WebkitBackfaceVisibility:hidden] overflow-hidden"
                style={{
                  transform: "rotateY(180deg)",
                }}
              >
                {/* Back Tinder Stamps */}
                <div
                  className="absolute top-6 left-6 z-20 pointer-events-none px-3 py-1.5 rounded-xl border-4 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-black text-lg tracking-wider uppercase -rotate-12 bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: rightOpacity }}
                >
                  ĐÃ NHỚ ✓
                </div>
                <div
                  className="absolute top-6 right-6 z-20 pointer-events-none px-3 py-1.5 rounded-xl border-4 border-rose-500 text-rose-600 dark:text-rose-400 font-black text-lg tracking-wider uppercase rotate-12 bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: leftOpacity }}
                >
                  CHƯA THUỘC ✗
                </div>
                <div
                  className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1.5 rounded-xl border-4 border-amber-500 text-amber-600 dark:text-amber-400 font-black text-base tracking-wider uppercase bg-white/95 dark:bg-slate-900/95 shadow-md transition-opacity duration-75"
                  style={{ opacity: upOpacity }}
                >
                  CẦN ÔN KỸ ⭐
                </div>

                {/* Top Bar on Back */}
                <div className="w-full flex items-center justify-between text-xs text-slate-400">
                  <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300">
                    {formatPartOfSpeech(currentWord.partOfSpeech)}
                  </span>
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    data-no-drag
                    className="relative z-30 flex items-center gap-1.5"
                  >
                    <VocabAudioButton word={currentWord} compact />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                    <Rotate3D className="size-3.5" />
                    Mặt sau (Nghĩa)
                  </span>
                </div>

                {/* Back Content */}
                <div className="space-y-3 my-auto w-full px-2">
                  <h3 className="text-2xl sm:text-3xl font-black text-violet-700 dark:text-violet-300 leading-tight">
                    {currentWord.meaningVi}
                  </h3>

                  {currentWord.definitionEn && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {currentWord.definitionEn}
                    </p>
                  )}

                  {/* Example sentence */}
                  {(currentWord.exampleEn || currentWord.examples?.[0]?.sentence) && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <p className="font-semibold italic">
                        &ldquo;{currentWord.exampleEn || currentWord.examples?.[0]?.sentence}&rdquo;
                      </p>
                      {(currentWord.exampleVi || currentWord.examples?.[0]?.translation) && (
                        <p className="text-[11px] text-slate-400">
                          {currentWord.exampleVi || currentWord.examples?.[0]?.translation}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Collocation chip if available */}
                  {currentWord.collocations && currentWord.collocations.length > 0 && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-violet-100/60 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                      <Sparkles className="size-3 text-violet-500" />
                      <span>Cụm từ: {currentWord.collocations[0].collocation}</span>
                    </div>
                  )}
                </div>

                {/* Bottom Card Footer hint */}
                <div className="w-full flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-rose-500">← Chưa thuộc</span>
                  <span className="font-bold text-violet-500">Space: Lật</span>
                  <span className="font-bold text-emerald-500">Đã nhớ →</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Island / Tinder Dock */}
      <div className="p-4 sm:p-6 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 backdrop-blur-sm">
        <div className="flex items-end justify-center gap-2.5 sm:gap-6 max-w-md mx-auto">
          {/* 1. Undo Button */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={currentIndex === 0 || history.length === 0}
              onClick={handleUndo}
              className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white dark:bg-slate-800 text-amber-500 dark:text-amber-400 border border-amber-200/80 dark:border-amber-900/60 shadow-md shadow-amber-500/10 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 hover:shadow-lg hover:shadow-amber-500/20 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:scale-100 cursor-pointer"
              title="Hoàn tác thẻ vừa quẹt (Z hoặc Backspace)"
            >
              <Undo2 className="size-5 transition-transform group-hover:-rotate-45" />
            </button>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-tight">
              Hoàn tác <kbd className="font-mono text-[9px] px-1 py-0.2 rounded bg-slate-200/70 dark:bg-slate-700">Z</kbd>
            </span>
          </div>

          {/* 2. Swipe Left: Unknown (Pass / Dislike) */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => executeSwipe("left")}
              className="group relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white dark:bg-slate-800 text-rose-500 hover:text-white hover:bg-gradient-to-tr hover:from-rose-600 hover:to-red-500 border-2 border-rose-200 dark:border-rose-900/80 shadow-xl shadow-rose-500/15 hover:shadow-2xl hover:shadow-rose-500/35 flex items-center justify-center transition-all duration-200 hover:scale-108 active:scale-92 cursor-pointer ring-0 hover:ring-4 hover:ring-rose-500/20"
              title="Chưa nhớ - Quẹt Trái (Phím ← hoặc A)"
            >
              <X className="size-8 sm:size-9 stroke-[2.8] transition-transform group-hover:rotate-90 duration-200" />
            </button>
            <span className="text-[11px] font-black text-rose-600 dark:text-rose-400 tracking-tight">
              Chưa thuộc <kbd className="font-mono text-[9px] px-1 py-0.2 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-600">A</kbd>
            </span>
          </div>

          {/* 3. Flip Card (Center Pivot) */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsFlipped((f) => !f)}
              className="group relative w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/40 flex items-center justify-center transition-all duration-200 hover:scale-112 active:scale-90 cursor-pointer ring-0 hover:ring-4 hover:ring-indigo-500/20"
              title="Lật thẻ xem nghĩa (Phím Space hoặc Enter)"
            >
              <Rotate3D className="size-6 transition-transform group-hover:rotate-180 duration-300" />
            </button>
            <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 tracking-tight">
              Lật thẻ <kbd className="font-mono text-[9px] px-1 py-0.2 rounded bg-violet-100 dark:bg-violet-950/60 text-violet-700">Space</kbd>
            </span>
          </div>

          {/* 4. Swipe Up: Starred / Review Later */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => executeSwipe("up")}
              className="group relative w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-white dark:bg-slate-800 text-amber-500 hover:text-white hover:bg-gradient-to-tr hover:from-amber-500 hover:to-yellow-500 border-2 border-amber-200 dark:border-amber-900/80 shadow-lg shadow-amber-500/15 hover:shadow-xl hover:shadow-amber-500/30 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 cursor-pointer ring-0 hover:ring-4 hover:ring-amber-500/20"
              title="Đánh dấu cần ôn kỹ sau (Phím ↑ hoặc S)"
            >
              <Star className="size-6 fill-amber-500 group-hover:fill-white transition-transform group-hover:scale-110 duration-200" />
            </button>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tracking-tight">
              Ôn kỹ <kbd className="font-mono text-[9px] px-1 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700">S</kbd>
            </span>
          </div>

          {/* 5. Swipe Right: Known (Like / Mastered) */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => executeSwipe("right")}
              className="group relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white dark:bg-slate-800 text-emerald-500 hover:text-white hover:bg-gradient-to-tr hover:from-emerald-600 hover:to-teal-500 border-2 border-emerald-200 dark:border-emerald-900/80 shadow-xl shadow-emerald-500/15 hover:shadow-2xl hover:shadow-emerald-500/35 flex items-center justify-center transition-all duration-200 hover:scale-108 active:scale-92 cursor-pointer ring-0 hover:ring-4 hover:ring-emerald-500/20"
              title="Đã nhớ - Quẹt Phải (Phím → hoặc D)"
            >
              <Check className="size-8 sm:size-9 stroke-[2.8] transition-transform group-hover:scale-115 duration-200" />
            </button>
            <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              Đã nhớ <kbd className="font-mono text-[9px] px-1 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700">D</kbd>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
