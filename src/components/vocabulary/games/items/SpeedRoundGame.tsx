"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import { buildClozeSentence, formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gamepad2,
  Medal,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

type QuestionType = "EN_TO_VI" | "VI_TO_EN" | "CLOZE";

interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface QuestionData {
  type: QuestionType;
  word: VocabWord;
  promptText: string;
  promptSubtext?: string;
  badgeLabel: string;
  options: QuizOption[];
  clozeBefore?: string;
  clozeAfter?: string;
}

// Compute combo multiplier: cứ 3 câu đúng liên tiếp → tăng hệ số
function getMultiplier(streak: number): number {
  if (streak >= 12) return 3;
  if (streak >= 9) return 2.5;
  if (streak >= 6) return 2;
  if (streak >= 3) return 1.5;
  return 1;
}

const LOCAL_STORAGE_BEST_KEY = "lingoarena_speed_round_record";

export default function SpeedRoundGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && w.meaningVi),
    [words],
  );

  // Game States: "ready" (màn hình chuẩn bị) | "playing" | "finished"
  const [gameState, setGameState] = useState<"ready" | "playing" | "finished">("ready");
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  // Question State
  const [questionIndex, setQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  // High score record
  const [previousBest, setPreviousBest] = useState<number>(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Load previous best on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(LOCAL_STORAGE_BEST_KEY);
      if (saved) {
        setPreviousBest(parseInt(saved, 10) || 0);
      }
    }
  }, []);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const hasFinishedRef = useRef(false);

  // Timer loop when playing
  useEffect(() => {
    if (gameState !== "playing") return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setGameState("finished");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState]);

  // Handle Game Finish logic (runs exactly once when game finishes)
  useEffect(() => {
    if (gameState !== "finished" || hasFinishedRef.current) return;
    hasFinishedRef.current = true;

    // Check personal best record
    if (score > previousBest) {
      setIsNewRecord(true);
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_BEST_KEY, score.toString());
      }
    } else {
      setIsNewRecord(false);
    }

    onFinishRef.current?.({
      score,
      accuracy: Math.round((correctCount / Math.max(answeredCount, 1)) * 100),
      total: answeredCount,
    });
  }, [gameState, score, correctCount, answeredCount, previousBest]);

  // Generate question for current index
  useEffect(() => {
    if (gameState !== "playing" || eligibleWords.length < 2) return;

    const randomWord = eligibleWords[Math.floor(Math.random() * eligibleWords.length)];
    const distractors = shuffleArray(
      eligibleWords.filter((w) => w.id !== randomWord.id),
    ).slice(0, 3);

    // Randomize between 3 question types
    const availableTypes: QuestionType[] = ["EN_TO_VI", "VI_TO_EN"];
    if (randomWord.exampleEn && randomWord.exampleEn.trim().length > 10) {
      availableTypes.push("CLOZE");
    }
    const chosenType = availableTypes[Math.floor(Math.random() * availableTypes.length)];

    let options: QuizOption[] = [];
    let promptText = "";
    let promptSubtext = "";
    let badgeLabel = "";
    let clozeBefore = "";
    let clozeAfter = "";

    if (chosenType === "EN_TO_VI") {
      badgeLabel = "Anh ➔ Việt";
      promptText = randomWord.headword;
      const ipa = formatIpa(randomWord);
      if (ipa) promptSubtext = `[${ipa}] · ${randomWord.partOfSpeech || "từ vựng"}`;

      options = shuffleArray([
        { id: randomWord.id, text: randomWord.meaningVi, isCorrect: true },
        ...distractors.map((d) => ({ id: d.id, text: d.meaningVi, isCorrect: false })),
      ]);
    } else if (chosenType === "VI_TO_EN") {
      badgeLabel = "Việt ➔ Anh";
      promptText = randomWord.meaningVi;
      if (randomWord.partOfSpeech) promptSubtext = `(${randomWord.partOfSpeech})`;

      options = shuffleArray([
        { id: randomWord.id, text: randomWord.headword, isCorrect: true },
        ...distractors.map((d) => ({ id: d.id, text: d.headword, isCorrect: false })),
      ]);
    } else {
      // CLOZE
      badgeLabel = "Điền vào câu";
      const cloze = buildClozeSentence(randomWord);
      clozeBefore = cloze.before;
      clozeAfter = cloze.after;
      promptText = "Chọn từ thích hợp điền vào chỗ trống:";
      promptSubtext = `Nghĩa: ${randomWord.meaningVi}`;

      options = shuffleArray([
        { id: randomWord.id, text: randomWord.headword, isCorrect: true },
        ...distractors.map((d) => ({ id: d.id, text: d.headword, isCorrect: false })),
      ]);
    }

    setCurrentQuestion({
      type: chosenType,
      word: randomWord,
      promptText,
      promptSubtext,
      badgeLabel,
      options,
      clozeBefore,
      clozeAfter,
    });

    setPickedOptionId(null);
    setIsAnswering(false);
  }, [questionIndex, gameState, eligibleWords]);

  // Handle answering an option
  const handleSelectOption = (option: QuizOption) => {
    if (isAnswering || pickedOptionId !== null || gameState !== "playing") return;

    setIsAnswering(true);
    setPickedOptionId(option.id);
    setAnsweredCount((c) => c + 1);

    if (option.isCorrect) {
      playSuccessSound();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      const mult = getMultiplier(nextStreak);
      const points = Math.round(10 * mult);
      setScore((s) => s + points);
      setCorrectCount((c) => c + 1);
    } else {
      playErrorSound();
      setStreak(0);
    }

    // Ultra-fast transition (180ms) for high-speed flow without waiting
    setTimeout(() => {
      setQuestionIndex((i) => i + 1);
    }, 180);
  };

  // Keyboard shortcut listener: 1, 2, 3, 4
  useEffect(() => {
    if (gameState !== "playing" || !currentQuestion || isAnswering) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      let targetIndex = -1;
      if (key === "1" || key.toLowerCase() === "a") targetIndex = 0;
      else if (key === "2" || key.toLowerCase() === "b") targetIndex = 1;
      else if (key === "3" || key.toLowerCase() === "c") targetIndex = 2;
      else if (key === "4" || key.toLowerCase() === "d") targetIndex = 3;

      if (targetIndex >= 0 && targetIndex < currentQuestion.options.length) {
        handleSelectOption(currentQuestion.options[targetIndex]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameState, currentQuestion, isAnswering]);

  const handleStartGame = () => {
    hasFinishedRef.current = false;
    setGameState("playing");
    setTimeLeft(60);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setQuestionIndex((i) => i + 1);
    setIsNewRecord(false);
  };

  if (!eligibleWords.length || eligibleWords.length < 4) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Đua Tốc Độ 60 Giây (cần tối thiểu 4 từ).
      </div>
    );
  }

  const currentMultiplier = getMultiplier(streak);

  // 1. READY SCREEN (Màn hình chuẩn bị)
  if (gameState === "ready") {
    return (
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-12 text-center space-y-8 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Icon & Title */}
        <div className="space-y-3 relative z-10">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-linear-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-xl shadow-orange-500/30 animate-pulse">
            <Timer className="size-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Đua Tốc Độ 60 Giây
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            Trong 60 giây, trả lời càng nhiều câu hỏi càng tốt. Trả lời đúng liên tiếp để kích hoạt hệ số nhân Combo <strong>x1 ➔ x3</strong>!
          </p>
        </div>

        {/* 3 Core Rules Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto relative z-10 text-left">
          <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-slate-800/60 border border-orange-200/60 dark:border-slate-700/60 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase text-orange-600 dark:text-orange-400">
              <Clock className="size-4" /> 60s Đếm Ngược
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Không giới hạn số câu. Tốc độ chuyển câu tức thì không có độ trễ.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200/60 dark:border-slate-700/60 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase text-amber-600 dark:text-amber-400">
              <Flame className="size-4" /> Combo x1 ➔ x3
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Cứ 3 câu đúng liên tiếp: x1.5 ➔ x2 ➔ x2.5 ➔ x3 điểm. Sai reset về x1.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-slate-800/60 border border-purple-200/60 dark:border-slate-700/60 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase text-purple-600 dark:text-purple-400">
              <Sparkles className="size-4" /> 3 Dạng Đố
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Xoay vòng ngẫu nhiên: Anh ➔ Việt, Việt ➔ Anh, Điền vào câu.
            </p>
          </div>
        </div>

        {/* Previous Best Record Badge */}
        {previousBest > 0 && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs font-bold text-amber-600 dark:text-amber-400">
            <Trophy className="size-4 text-amber-500" />
            <span>Kỷ lục cao nhất của bạn: <strong>{previousBest} điểm</strong></span>
          </div>
        )}

        {/* Launch Button */}
        <div className="pt-2 relative z-10">
          <button
            type="button"
            onClick={handleStartGame}
            className="inline-flex items-center gap-3 px-8 sm:px-10 py-4 rounded-2xl bg-linear-to-r from-orange-500 via-amber-500 to-yellow-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-base uppercase tracking-wider shadow-xl shadow-orange-500/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Play className="size-5 fill-current" />
            <span>Bắt Đầu Đua Ngay (60s)</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. FINISHED SCREEN (Màn hình kết quả)
  if (gameState === "finished") {
    const accuracy = Math.round((correctCount / Math.max(answeredCount, 1)) * 100);
    const difference = score - previousBest;

    return (
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-2xl space-y-8 animate-in zoom-in-95 duration-300 relative overflow-hidden text-center">
        {/* Top Celebration */}
        <div className="space-y-3">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-linear-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-xl shadow-amber-500/25 animate-bounce">
            <Trophy className="size-10" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            Hết Giờ! Đua Tốc Độ Hoàn Thành
          </h2>

          {/* Personal Record Notification */}
          {isNewRecord && difference > 0 ? (
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-black text-sm animate-pulse">
              <Crown className="size-5 text-emerald-500" />
              <span>KỶ LỤC MỚI! Bạn vừa vượt kỷ lục cũ +{difference} điểm!</span>
            </div>
          ) : previousBest > 0 ? (
            <p className="text-xs font-bold text-slate-400">
              Kỷ lục cao nhất của bạn: <strong className="text-amber-500">{previousBest} điểm</strong>
            </p>
          ) : null}
        </div>

        {/* 4 Stats Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto">
          {/* Total Score */}
          <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-slate-800/60 border border-orange-200/70 dark:border-slate-700 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tổng Điểm
            </span>
            <span className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-400 font-mono">
              {score}
            </span>
          </div>

          {/* Accuracy */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-slate-800/60 border border-emerald-200/70 dark:border-slate-700 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Đúng / Trả lời
            </span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {correctCount} / {answeredCount}
            </span>
          </div>

          {/* Max Combo */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200/70 dark:border-slate-700 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Combo Cao Nhất
            </span>
            <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono flex items-center justify-center gap-1">
              <Flame className="size-5 fill-current" />
              {maxStreak}
            </span>
          </div>

          {/* Pace */}
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-slate-800/60 border border-blue-200/70 dark:border-slate-700 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tỉ lệ chính xác
            </span>
            <span className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 font-mono">
              {accuracy}%
            </span>
          </div>
        </div>

        {/* Mini Leaderboard simulation (Bảng xếp hạng tuần) */}
        <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 max-w-md mx-auto space-y-3 text-left">
          <div className="flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-200">
            <span className="flex items-center gap-1.5">
              <Users className="size-4 text-primary" /> Bảng Xếp Hạng Tuần Này
            </span>
            <span className="text-slate-400 font-normal text-[11px]">Top Tay Đua</span>
          </div>

          <div className="space-y-1.5 text-xs font-bold">
            <div className="flex items-center justify-between p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <span className="flex items-center gap-2">
                <Medal className="size-4 text-amber-500" /> 1. Hoàng Minh (Pro)
              </span>
              <span>380 đ</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-200/50 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-2">
                <Medal className="size-4 text-slate-400" /> 2. Linh Lan
              </span>
              <span>310 đ</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-amber-700/10 text-amber-800 dark:text-amber-400">
              <span className="flex items-center gap-2">
                <Medal className="size-4 text-amber-700" /> 3. Bạn (Hôm nay)
              </span>
              <span className="text-primary font-black">{Math.max(score, previousBest)} đ</span>
            </div>
          </div>
        </div>

        {/* Retry Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleStartGame}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-linear-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-orange-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="size-4" /> Đua Lại Lượt Mới
          </button>
        </div>
      </div>
    );
  }

  // 3. PLAYING SCREEN (Màn hình đang đua tốc độ)
  if (!currentQuestion) return null;

  const isLowTime = timeLeft <= 10;

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xl space-y-6 select-none">
      {/* Top Header: Timer Bar, Combo Multiplier, Live Score */}
      <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          {/* Big Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-mono text-base font-black transition-all ${
              isLowTime
                ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30 animate-pulse scale-105"
                : "bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20"
            }`}
          >
            <Timer className="size-5" />
            <span>{timeLeft}s</span>
          </div>

          {/* Dynamic Combo Multiplier Badge */}
          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-black transition-all ${
                currentMultiplier >= 3
                  ? "bg-linear-to-r from-amber-500 to-rose-500 text-white shadow-lg shadow-amber-500/30 animate-bounce"
                  : currentMultiplier >= 2
                    ? "bg-linear-to-r from-amber-400 to-orange-500 text-white shadow-md shadow-orange-500/20 scale-105"
                    : currentMultiplier > 1
                      ? "bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400"
              }`}
            >
              <Flame className="size-4 fill-current" />
              <span>
                {currentMultiplier > 1 ? `x${currentMultiplier} Nhân Điểm` : `Combo ${streak}/3`}
              </span>
            </div>

            {/* Streak Counter */}
            {streak > 0 && (
              <span className="text-xs font-mono font-bold text-amber-500">
                ({streak} câu liên tiếp)
              </span>
            )}
          </div>

          {/* Live Score */}
          <div className="text-right">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              Điểm số
            </span>
            <span className="text-xl sm:text-2xl font-black text-primary font-mono">
              {score}
            </span>
          </div>
        </div>

        {/* 60s Progress Timeline Bar */}
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 rounded-full ${
              isLowTime
                ? "bg-rose-500"
                : "bg-linear-to-r from-orange-500 via-amber-400 to-emerald-400"
            }`}
            style={{ width: `${(timeLeft / 60) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Question Card Area */}
      <div className="space-y-6">
        {/* Question Prompt Stage */}
        <div className="text-center py-7 px-4 rounded-3xl bg-linear-to-b from-orange-50/70 via-amber-50/30 to-white dark:from-slate-800/80 dark:via-slate-800/40 dark:to-slate-900 border border-orange-200/60 dark:border-slate-800 space-y-3 relative overflow-hidden shadow-sm">
          {/* Badge Question Type */}
          <div className="flex items-center justify-center">
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-orange-500/10 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/20">
              {currentQuestion.badgeLabel}
            </span>
          </div>

          {/* Cloze Sentence Mode */}
          {currentQuestion.type === "CLOZE" ? (
            <div className="space-y-2">
              <p className="text-lg sm:text-2xl font-bold text-slate-800 dark:text-slate-100 max-w-xl mx-auto leading-relaxed">
                <span>{currentQuestion.clozeBefore}</span>
                <span className="inline-block px-3 py-1 mx-1.5 rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-mono font-black">
                  ? ? ?
                </span>
                <span>{currentQuestion.clozeAfter}</span>
              </p>
              {currentQuestion.promptSubtext && (
                <p className="text-xs font-semibold text-slate-400">
                  {currentQuestion.promptSubtext}
                </p>
              )}
            </div>
          ) : (
            // EN_TO_VI or VI_TO_EN Mode
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                {currentQuestion.promptText}
              </h2>
              {currentQuestion.promptSubtext && (
                <p className="text-sm font-semibold text-slate-400">
                  {currentQuestion.promptSubtext}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 4 Speed Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {currentQuestion.options.map((option, idx) => {
            const isPicked = pickedOptionId === option.id;
            const isAnswered = pickedOptionId !== null;

            let btnStyle =
              "border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-orange-400 hover:bg-orange-50/50 dark:hover:bg-orange-950/20";

            if (isAnswered) {
              if (option.isCorrect) {
                btnStyle =
                  "border-emerald-500 bg-emerald-500 text-white font-black shadow-lg shadow-emerald-500/30 scale-102";
              } else if (isPicked && !option.isCorrect) {
                btnStyle =
                  "border-rose-500 bg-rose-500 text-white font-black shadow-lg shadow-rose-500/30 animate-shake";
              } else {
                btnStyle = "border-slate-200 dark:border-slate-800 opacity-40";
              }
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(option)}
                className={`p-4 min-h-[64px] rounded-2xl border-2 font-bold text-sm sm:text-base transition-all duration-100 flex items-center justify-between gap-3 cursor-pointer select-none active:scale-95 shadow-sm ${btnStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                      isAnswered && option.isCorrect
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="line-clamp-2 text-left">{option.text}</span>
                </div>

                {isAnswered && option.isCorrect && (
                  <CheckCircle2 className="size-5 text-white shrink-0" />
                )}
                {isAnswered && isPicked && !option.isCorrect && (
                  <XCircle className="size-5 text-white shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Keyboard shortcut hint */}
        <p className="text-center text-[11px] font-semibold text-slate-400">
          Mẹo: Bấm phím <strong>1, 2, 3, 4</strong> hoặc <strong>A, B, C, D</strong> trên bàn phím để chọn siêu tốc!
        </p>
      </div>
    </div>
  );
}
