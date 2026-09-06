"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CornerDownLeft,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  Link2,
  RotateCcw,
  Send,
  ShieldAlert,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

const TARGET_CHAIN_LENGTH = 6;
const MAX_LIVES = 5;

function buildChainSequence(words: VocabWord[], targetLength: number): VocabWord[] {
  if (!words.length) return [];
  const shuffled = shuffleArray([...words]);
  const sequence: VocabWord[] = [shuffled[0]];
  const usedIds = new Set<string>([shuffled[0].id]);

  while (sequence.length < targetLength) {
    const lastWord = sequence[sequence.length - 1];
    const lastChar = lastWord.headword.trim().slice(-1).toUpperCase();

    // Find an unused word starting with lastChar
    const directMatch = shuffled.find(
      (w) =>
        !usedIds.has(w.id) &&
        w.headword.trim().toUpperCase().startsWith(lastChar),
    );

    if (directMatch) {
      sequence.push(directMatch);
      usedIds.add(directMatch.id);
    } else {
      // Fallback: pick any unused word
      const fallback = shuffled.find((w) => !usedIds.has(w.id));
      if (fallback) {
        sequence.push(fallback);
        usedIds.add(fallback.id);
      } else {
        break;
      }
    }
  }

  return sequence;
}

export default function WordChainGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () =>
      words.filter(
        (w) =>
          w.headword &&
          /^[a-zA-Z]+$/.test(w.headword.trim()) &&
          w.headword.trim().length >= 3 &&
          w.meaningVi,
      ),
    [words],
  );

  // Stable sequence built once per deck
  const [sequence, setSequence] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typedInput, setTypedInput] = useState("");
  const [revealedIndices, setRevealedIndices] = useState<number[]>([0]);
  const [hintUsedCount, setHintUsedCount] = useState(0);

  // Feedback & Submission Status
  const [submissionStatus, setSubmissionStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize sequence on first load
  useEffect(() => {
    if (eligibleWords.length < 2) return;
    const seq = buildChainSequence(eligibleWords, TARGET_CHAIN_LENGTH);
    setSequence(seq);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setLives(MAX_LIVES);
    setIsGameOver(false);
    setIsCompleted(false);
    setTypedInput("");
    setRevealedIndices([0]);
    setHintUsedCount(0);
    setSubmissionStatus("idle");
    setFeedbackMessage(null);
  }, [eligibleWords]);

  // Current anchor word & target word to guess
  const prevWord = sequence[currentIndex];
  const targetWord = sequence[currentIndex + 1];

  const neededStartingLetter = useMemo(() => {
    if (!targetWord) return "";
    return targetWord.headword.trim()[0].toUpperCase();
  }, [targetWord]);

  const targetHeadwordUpper = useMemo(() => {
    return targetWord ? targetWord.headword.toUpperCase().trim() : "";
  }, [targetWord]);

  // Handle guess submission
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!targetWord || isGameOver || isCompleted || submissionStatus === "correct") return;

    const cleanInput = typedInput.trim().toUpperCase();
    if (!cleanInput) return;

    // Check starting letter
    if (!cleanInput.startsWith(neededStartingLetter)) {
      setSubmissionStatus("wrong");
      playErrorSound();
      setFeedbackMessage({
        type: "error",
        text: `Từ bắt buộc phải bắt đầu bằng chữ cái "${neededStartingLetter}"!`,
      });
      setTimeout(() => setSubmissionStatus("idle"), 800);
      return;
    }

    const cleanTarget = targetWord.headword.toUpperCase().trim();

    if (cleanInput === cleanTarget) {
      // CORRECT!
      setSubmissionStatus("correct");
      playSuccessSound();
      playResultFeedback(targetWord, true);

      const pointsEarned = 150 + streak * 30 - hintUsedCount * 20;
      const nextScore = score + Math.max(50, pointsEarned);
      const nextStreak = streak + 1;
      const nextIndex = currentIndex + 1;

      setScore(nextScore);
      setStreak(nextStreak);
      setFeedbackMessage({
        type: "success",
        text: `Chính xác! Đã nối thành công từ "${cleanTarget}" (+${Math.max(50, pointsEarned)} điểm)`,
      });

      // Keep success state for 1.3s so player sees green boxes & notification
      setTimeout(() => {
        if (nextIndex >= sequence.length - 1) {
          setIsCompleted(true);
          if (onFinish) {
            onFinish({
              score: nextScore + 300,
              accuracy: 100,
              total: sequence.length,
            });
          }
        } else {
          setCurrentIndex(nextIndex);
          setTypedInput("");
          setRevealedIndices([0]);
          setHintUsedCount(0);
          setSubmissionStatus("idle");
          setFeedbackMessage(null);
          setTimeout(() => inputRef.current?.focus(), 100);
        }
      }, 1300);
    } else {
      // WRONG!
      setSubmissionStatus("wrong");
      playErrorSound();
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      setFeedbackMessage({
        type: "error",
        text: `Sai rồi! Đáp án gồm ${cleanTarget.length} chữ cái, bắt đầu bằng "${neededStartingLetter}". Hãy thử lại!`,
      });

      setTimeout(() => setSubmissionStatus("idle"), 800);

      if (nextLives <= 0) {
        setIsGameOver(true);
        if (onFinish) {
          onFinish({
            score,
            accuracy: Math.round((currentIndex / Math.max(sequence.length - 1, 1)) * 100),
            total: sequence.length,
          });
        }
      }
    }
  };

  // Reveal a hint letter
  const handleUseHint = () => {
    if (!targetWord || isGameOver || isCompleted) return;
    const wordLen = targetHeadwordUpper.length;
    const unrevealed = [];
    for (let i = 0; i < wordLen; i++) {
      if (!revealedIndices.includes(i)) {
        unrevealed.push(i);
      }
    }

    if (unrevealed.length <= 1) return;

    const nextReveal = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    setRevealedIndices((prev) => [...prev, nextReveal]);
    setHintUsedCount((c) => c + 1);

    // Also auto-fill that hinted letter into typedInput if empty
    if (!typedInput) {
      setTypedInput(neededStartingLetter);
    }
  };

  const handleRestart = () => {
    if (eligibleWords.length < 2) return;
    const seq = buildChainSequence(eligibleWords, TARGET_CHAIN_LENGTH);
    setSequence(seq);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setLives(MAX_LIVES);
    setIsGameOver(false);
    setIsCompleted(false);
    setTypedInput("");
    setRevealedIndices([0]);
    setHintUsedCount(0);
    setSubmissionStatus("idle");
    setFeedbackMessage(null);
  };

  if (!eligibleWords.length || sequence.length < 2) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Nối Từ Word Chain.
      </div>
    );
  }

  // GAME OVER SCREEN
  if (isGameOver) {
    return (
      <div className="rounded-3xl border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20 p-8 sm:p-12 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center mx-auto shadow-lg shadow-rose-500/10">
          <Skull className="size-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Hết Trái Tim Cơ Hội!
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Bạn đã dùng hết {MAX_LIVES} cơ hội. Từ nối tiếp chính xác là:{" "}
            <strong className="text-rose-600 dark:text-rose-400 uppercase font-black tracking-wider">
              {targetWord?.headword}
            </strong>{" "}
            ({targetWord?.meaningVi}).
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-500 pt-1">
          <span>Chuỗi đạt được: <strong>{currentIndex + 1} / {sequence.length} từ</strong></span>
          <span>·</span>
          <span>Điểm số: <strong className="text-primary">{score}</strong></span>
        </div>

        <div className="pt-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-linear-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-sm shadow-xl shadow-rose-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="size-4" /> Thử Lại Chuỗi Mới
          </button>
        </div>
      </div>
    );
  }

  // VICTORY SCREEN
  if (isCompleted) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-linear-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto text-amber-300 shadow-xl animate-bounce">
          <Trophy className="size-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl sm:text-3xl font-black">
            Chúc Mừng! Đã Nối Xong Chuỗi {sequence.length} Từ!
          </h3>
          <p className="text-sm text-blue-100 max-w-md mx-auto leading-relaxed">
            Bạn đã xuất sắc hoàn thành toàn bộ mắt xích từ vựng mà không bị đứt đoạn. Kỹ năng từ vựng tuyệt vời!
          </p>
        </div>

        {/* Final Chain Summary Display */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto py-3">
          {sequence.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-white/20 text-white font-mono font-bold text-xs">
                {item.headword}
              </span>
              {idx < sequence.length - 1 && (
                <ArrowRight className="size-3 text-amber-300 shrink-0" />
              )}
            </div>
          ))}
        </div>

        <div className="pt-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white text-indigo-700 hover:bg-blue-50 font-black text-sm shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="size-4" /> Chơi Lại Chuỗi Khác
          </button>
        </div>
      </div>
    );
  }

  const prevWordHeadword = prevWord?.headword?.toUpperCase().trim() || "";
  const prevWordLastChar = prevWordHeadword.slice(-1);

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-5 sm:p-8 shadow-2xl space-y-6">
      {/* Top HUD: Step, Hearts, Score */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <Link2 className="size-4" /> Mắt Xích {currentIndex + 1} / {sequence.length - 1}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* 5 Hearts */}
          <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 rounded-2xl border border-rose-200/60 dark:border-rose-900/40">
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <Heart
                key={i}
                className={`size-4 transition-all duration-300 ${
                  i < lives
                    ? "text-rose-500 fill-rose-500 scale-100 drop-shadow-[0_0_6px_rgba(244,63,94,0.4)]"
                    : "text-slate-300 dark:text-slate-700 scale-90 opacity-40"
                }`}
              />
            ))}
          </div>

          {/* Streak */}
          {streak > 1 && (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-black">
              <Flame className="size-3.5 fill-current" />
              <span>x{streak}</span>
            </div>
          )}

          {/* Score */}
          <span className="text-xs font-bold text-slate-500">
            Điểm: <strong className="text-primary text-base">{score}</strong>
          </span>
        </div>
      </div>

      {/* CHUỖI TỪ ĐÃ VÀ ĐANG NỐI (VISUAL WORD CHAIN TRACKER) */}
      <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400">
          <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-black">
            <Link2 className="size-4 text-primary" /> Chuỗi từ đang nối ({currentIndex + 1}/{sequence.length}):
          </span>
          <span className="text-[11px] text-slate-400">Chữ cuối nối vào chữ đầu</span>
        </div>

        {/* Horizontal Chain Stream */}
        <div className="flex items-center gap-2 overflow-x-auto py-2 px-1 no-scrollbar">
          {sequence.map((wordItem, idx) => {
            const isSolved = idx <= currentIndex;
            const isCurrentTarget = idx === currentIndex + 1;
            const itemHeadword = wordItem.headword.toUpperCase().trim();
            const lastChar = itemHeadword.slice(-1);

            return (
              <div key={wordItem.id || idx} className="flex items-center gap-2 shrink-0">
                {isSolved ? (
                  // Solved Word Badge
                  <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500/60 text-emerald-800 dark:text-emerald-200 flex items-center gap-2 shadow-xs transition-all">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-mono font-black text-sm tracking-wide">
                        {itemHeadword.slice(0, -1)}
                        <strong className="text-amber-500 dark:text-amber-400 font-extrabold underline decoration-2">
                          {lastChar}
                        </strong>
                      </span>
                      <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 line-clamp-1 max-w-[100px]">
                        {wordItem.meaningVi}
                      </span>
                    </div>
                  </div>
                ) : isCurrentTarget ? (
                  // Currently Guessing Word Slot
                  <div className="px-4 py-2 rounded-2xl bg-amber-500/10 border-2 border-amber-500 text-amber-700 dark:text-amber-300 flex items-center gap-2 shadow-md ring-4 ring-amber-400/20 animate-pulse">
                    <Sparkles className="size-4 text-amber-500 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-mono font-black text-sm tracking-wider">
                        {neededStartingLetter} _ _ _ ?
                      </span>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                        Đang đoán...
                      </span>
                    </div>
                  </div>
                ) : (
                  // Future Word Slot
                  <div className="px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-400 opacity-50 flex items-center gap-1.5 text-xs font-mono">
                    <span>#{idx + 1}</span>
                    <span>······</span>
                  </div>
                )}

                {/* Arrow connector between chain links */}
                {idx < sequence.length - 1 && (
                  <ArrowRight
                    className={`size-3.5 shrink-0 ${
                      idx < currentIndex
                        ? "text-emerald-500"
                        : idx === currentIndex
                          ? "text-amber-500 animate-pulse"
                          : "text-slate-300 dark:text-slate-700"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* CLUE CARD & INTERACTIVE LETTER BOXES */}
      {targetWord && (
        <div className="p-6 sm:p-8 rounded-3xl bg-linear-to-b from-blue-50/70 via-indigo-50/30 to-purple-50/20 dark:from-slate-850 dark:via-slate-800/60 dark:to-slate-900 border-2 border-blue-500/20 dark:border-blue-500/10 space-y-5 text-center shadow-lg transition-all">
          {/* Header Clue Prompt */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-black">
              <span>Từ trước:</span>
              <strong className="font-mono">{prevWordHeadword}</strong>
              <span className="text-slate-400">➔</span>
              <span>Bắt đầu bằng chữ:</span>
              <span className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center text-sm font-black shadow-xs">
                {neededStartingLetter}
              </span>
            </div>

            {targetWord.partOfSpeech && (
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                {targetWord.partOfSpeech}
              </span>
            )}
          </div>

          {/* Vietnamese Meaning Clue (Prominent) */}
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Nghĩa Tiếng Việt cần đoán:
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {targetWord.meaningVi}
            </h3>
          </div>

          {/* English Definition Clue */}
          {targetWord.definitionEn && (
            <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 flex items-start justify-center gap-2.5 max-w-lg mx-auto shadow-2xs">
              <BookOpen className="size-4 text-blue-500 shrink-0 mt-0.5" />
              <p className="italic leading-relaxed text-left">
                &ldquo;{targetWord.definitionEn}&rdquo;
              </p>
            </div>
          )}

          {/* INTERACTIVE LETTER BOXES: Shows user typed letters & highlights Correct/Wrong */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 flex-wrap">
              {targetHeadwordUpper.split("").map((targetChar, idx) => {
                const userChar = typedInput[idx] || "";
                const isHinted = revealedIndices.includes(idx);
                const displayedChar = userChar || (isHinted ? targetChar : "");
                const isCurrentCursor = idx === typedInput.length && submissionStatus === "idle";

                let boxClass =
                  "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white";

                if (submissionStatus === "correct") {
                  boxClass =
                    "border-emerald-500 bg-emerald-500 text-white font-black shadow-lg shadow-emerald-500/40 scale-105 animate-bounce";
                } else if (submissionStatus === "wrong") {
                  boxClass =
                    "border-rose-500 bg-rose-500 text-white font-black shadow-lg shadow-rose-500/40 animate-shake";
                } else if (userChar) {
                  boxClass =
                    "border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-200 font-black shadow-xs";
                } else if (isHinted) {
                  boxClass =
                    "border-amber-500/80 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-black";
                } else if (isCurrentCursor) {
                  boxClass =
                    "border-amber-500 ring-2 ring-amber-400/40 bg-amber-50/20 dark:bg-amber-950/10";
                }

                return (
                  <div
                    key={idx}
                    onClick={() => inputRef.current?.focus()}
                    className={`w-10 h-12 sm:w-12 sm:h-14 rounded-2xl border-2 font-mono font-black text-xl sm:text-2xl flex items-center justify-center transition-all cursor-text select-none ${boxClass}`}
                  >
                    {displayedChar}
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-slate-400">
              Từ gồm <strong>{targetHeadwordUpper.length}</strong> chữ cái · Nhập chữ trên bàn phím để điền vào ô
            </p>
          </div>

          {/* FEEDBACK STATUS BANNER (THÔNG BÁO KẾT QUẢ ĐÚNG / SAI RÕ RÀNG) */}
          {feedbackMessage && (
            <div
              className={`p-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 max-w-xl mx-auto shadow-sm animate-in fade-in duration-200 ${
                feedbackMessage.type === "success"
                  ? "bg-emerald-500 text-white shadow-emerald-500/20"
                  : "bg-rose-500 text-white shadow-rose-500/20 animate-shake"
              }`}
            >
              {feedbackMessage.type === "success" ? (
                <CheckCircle2 className="size-5 shrink-0" />
              ) : (
                <ShieldAlert className="size-5 shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
          )}

          {/* Interactive Guess Input Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-3 pt-1"
          >
            <div className="flex flex-col sm:flex-row items-stretch gap-3 max-w-xl mx-auto">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type="text"
                  value={typedInput}
                  disabled={submissionStatus === "correct"}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setTypedInput(val);
                    if (feedbackMessage) setFeedbackMessage(null);
                  }}
                  placeholder={`Nhập từ bắt đầu bằng "${neededStartingLetter}"...`}
                  maxLength={targetHeadwordUpper.length}
                  className="w-full h-14 pl-5 pr-12 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-lg font-black tracking-widest uppercase placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 shadow-sm transition-all"
                />

                {typedInput && submissionStatus !== "correct" && (
                  <button
                    type="button"
                    onClick={() => {
                      setTypedInput("");
                      inputRef.current?.focus();
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                  >
                    <XCircle className="size-5" />
                  </button>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!typedInput.trim() || submissionStatus === "correct"}
                className="h-14 px-7 rounded-2xl bg-linear-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-indigo-500/25 hover:scale-102 active:scale-98 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer shrink-0"
              >
                <span>Xác nhận nối</span>
                <Send className="size-4" />
              </button>

              {/* Hint Button */}
              <button
                type="button"
                onClick={handleUseHint}
                disabled={
                  revealedIndices.length >= targetHeadwordUpper.length - 1 ||
                  submissionStatus === "correct"
                }
                title="Mở thêm 1 chữ cái gợi ý"
                className="h-14 px-4 rounded-2xl border-2 border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 hover:bg-amber-100 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0"
              >
                <Lightbulb className="size-4 text-amber-500" />
                <span className="hidden sm:inline">Gợi ý</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
