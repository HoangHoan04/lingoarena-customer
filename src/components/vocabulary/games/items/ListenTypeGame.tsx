"use client";

import { playErrorSound, playResultFeedback, playSuccessSound, pronounceWord, speakWithTTS } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { CheckCircle2, Headphones, Heart, Lightbulb, Play, RotateCcw, Skull, Snail, Volume2, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";

const MAX_LIVES = 4;

export default function ListenTypeGame({ words, onFinish, onAnswer }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && /^[a-zA-Z\s-]+$/.test(w.headword)),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [typedInput, setTypedInput] = useState("");
  const [showIpa, setShowIpa] = useState(false);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  // Auto-play audio on question change
  useEffect(() => {
    if (!currentWord) return;
    setTypedInput("");
    setShowIpa(false);
    setIsAnswered(false);
    setIsCorrect(false);

    const timer = setTimeout(() => {
      pronounceWord(currentWord, "us");
    }, 300);

    return () => clearTimeout(timer);
  }, [currentIndex, currentWord]);

  const handlePlayNormal = () => {
    if (currentWord) pronounceWord(currentWord, "us");
  };

  const handlePlaySlow = () => {
    if (currentWord) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(currentWord.headword);
        u.lang = "en-US";
        u.rate = 0.65;
        window.speechSynthesis.speak(u);
      } else {
        pronounceWord(currentWord, "us");
      }
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered || !currentWord || isGameOver) return;

    const cleanInput = typedInput.trim().toLowerCase();
    const cleanTarget = currentWord.headword.trim().toLowerCase();

    const matched = cleanInput === cleanTarget;
    setIsAnswered(true);
    setIsCorrect(matched);

    let nextLives = lives;
    if (matched) {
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
            accuracy: Math.round(((correctCount + (matched ? 1 : 0)) / (currentIndex + 1)) * 100),
            total: eligibleWords.length,
          });
        }
        return;
      }

      if (currentIndex + 1 < eligibleWords.length) {
        setCurrentIndex((i) => i + 1);
      } else if (onFinish) {
        onFinish({
          score: score + (matched ? 100 + streak * 20 : 0),
          accuracy: Math.round(((correctCount + (matched ? 1 : 0)) / (currentIndex + 1)) * 100),
          total: eligibleWords.length,
        });
      }
    }, 1500);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Listen & Type.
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
          Bạn đã gõ sai chính tả {MAX_LIVES} lần. Hãy luyện nghe kỹ lại phát âm và thử lại nhé!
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
              setIsAnswered(false);
              setTypedInput("");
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
        <span className="text-xs font-bold text-blue-500 dark:text-blue-300">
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

      {/* Audio Play Center Stage */}
      <div className="text-center py-8 px-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-5">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
          <Headphones className="size-10" />
        </div>

        <p className="text-sm font-bold text-slate-500">
          Nghe phát âm chuẩn và gõ lại chính xác từ vựng tiếng Anh
        </p>

        {/* Audio Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePlayNormal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary/90 text-on-brand text-xs font-bold cursor-pointer transition-all hover:scale-105"
          >
            <Volume2 className="size-4" />
            <span>Nghe lại</span>
          </button>

          <button
            type="button"
            onClick={handlePlaySlow}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-all"
          >
            <Snail className="size-4 text-amber-500 dark:text-amber-300" />
            <span>Nghe chậm (0.65x)</span>
          </button>
        </div>

        {/* Hint Options */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowIpa(!showIpa)}
            className="text-xs font-bold text-slate-400 hover:text-primary transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <Lightbulb className="size-3.5" />
            <span>{showIpa ? `Ẩn IPA ${ipa}` : "Xem gợi ý phiên âm IPA"}</span>
          </button>
        </div>
      </div>

      {/* Typing Form */}
      <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-4">
        <div className="relative">
          <input
            type="text"
            autoFocus
            disabled={isAnswered}
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Gõ từ bạn nghe được tại đây..."
            className="w-full h-14 px-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-lg sm:text-xl font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={isAnswered || !typedInput.trim()}
          className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90 text-on-brand font-bold text-sm cursor-pointer transition-all hover:scale-101 disabled:opacity-50"
        >
          Kiểm tra câu trả lời
        </button>
      </form>

      {/* Answer Feedback */}
      {isAnswered && (
        <div
          className={`max-w-md mx-auto p-4 rounded-2xl border flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${
            isCorrect
              ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {isCorrect ? (
              <CheckCircle2 className="size-5 text-emerald-500 dark:text-emerald-300 shrink-0" />
            ) : (
              <XCircle className="size-5 text-rose-500 dark:text-rose-300 shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold">
                {isCorrect ? "Chính xác tuyệt đối!" : "Chưa chính xác!"}
              </p>
              <p className="text-sm font-bold">
                Đáp án: <strong>{currentWord.headword}</strong> ({currentWord.meaningVi})
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
