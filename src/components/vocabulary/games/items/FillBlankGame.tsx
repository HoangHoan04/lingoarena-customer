"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound } from "@/lib/sound";
import { buildClozeSentence, formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Heart,
  HelpCircle,
  Keyboard,
  Lightbulb,
  MousePointerClick,
  RotateCcw,
  Send,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

const MAX_LIVES = 5;

interface DistractorOption {
  headword: string;
  meaningVi?: string;
  partOfSpeech?: string;
  isCorrect: boolean;
}

const POS_LABELS: Record<string, string> = {
  verb: "Động từ (v)",
  noun: "Danh từ (n)",
  adjective: "Tính từ (adj)",
  adverb: "Trạng từ (adv)",
  preposition: "Giới từ (prep)",
  conjunction: "Liên từ (conj)",
  phrase: "Cụm từ (phrase)",
  idiom: "Thành ngữ (idiom)",
};

function formatPartOfSpeech(pos?: string): string {
  if (!pos) return "";
  const lower = pos.toLowerCase().trim();
  return POS_LABELS[lower] || pos;
}

export default function FillBlankGame({ words, onFinish }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && (w.exampleEn || w.examples?.length || w.meaningVi)),
    [words],
  );

  // Play mode: "quiz" (Multiple Choice) vs "typing" (Free text input)
  const [playMode, setPlayMode] = useState<"quiz" | "typing">("quiz");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [typedInput, setTypedInput] = useState("");
  const [options, setOptions] = useState<DistractorOption[]>([]);
  const [eliminatedOptions, setEliminatedOptions] = useState<string[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);

  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [selectedWord, setSelectedWord] = useState<string>("");

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const hasFinishedRef = useRef(false);

  const currentWord = eligibleWords[currentIndex];

  const cloze = useMemo(() => {
    if (!currentWord) return { before: "", after: "", answer: "", hasExample: false };
    return buildClozeSentence(currentWord);
  }, [currentWord]);

  // Sentence Vietnamese translation if available
  const sentenceTranslation = useMemo(() => {
    if (!currentWord) return "";
    return (
      currentWord.exampleVi ||
      currentWord.examples?.[0]?.translation ||
      ""
    );
  }, [currentWord]);

  // Collocation if available
  const matchingCollocation = useMemo(() => {
    if (!currentWord || !currentWord.collocations || currentWord.collocations.length === 0) {
      return null;
    }
    return currentWord.collocations[0];
  }, [currentWord]);

  // Generate Options for current word:
  // Smart distractor selection: prioritize same part-of-speech to create authentic exam distractors (like TOEIC/IELTS)
  useEffect(() => {
    if (!currentWord) return;

    const currentHeadword = currentWord.headword.trim();
    const currentTargetAnswer = cloze.answer.trim() || currentHeadword;
    const currentPos = currentWord.partOfSpeech?.toLowerCase().trim();

    // 1. Same POS candidates
    const samePosWords = eligibleWords.filter(
      (w) =>
        w.id !== currentWord.id &&
        w.headword.trim().toLowerCase() !== currentHeadword.toLowerCase() &&
        w.partOfSpeech &&
        w.partOfSpeech.toLowerCase().trim() === currentPos,
    );

    // 2. Confusable/related candidates
    const relatedHeadwords = (currentWord.relations || [])
      .map((r) => r.relatedHeadword?.trim())
      .filter(Boolean) as string[];

    const relatedWords = eligibleWords.filter(
      (w) =>
        w.id !== currentWord.id &&
        relatedHeadwords.some((rh) => rh.toLowerCase() === w.headword.trim().toLowerCase()),
    );

    // 3. Other words
    const otherWords = eligibleWords.filter(
      (w) =>
        w.id !== currentWord.id &&
        w.headword.trim().toLowerCase() !== currentHeadword.toLowerCase(),
    );

    // Combine pool prioritizing same POS & related words
    const pool = [
      ...shuffleArray(samePosWords),
      ...shuffleArray(relatedWords),
      ...shuffleArray(otherWords),
    ];

    // Remove duplicates
    const uniquePool: VocabWord[] = [];
    const seenWords = new Set<string>([currentHeadword.toLowerCase()]);
    for (const w of pool) {
      const lower = w.headword.trim().toLowerCase();
      if (!seenWords.has(lower)) {
        seenWords.add(lower);
        uniquePool.push(w);
      }
      if (uniquePool.length >= 3) break;
    }

    const distractorItems: DistractorOption[] = uniquePool.map((w) => ({
      headword: w.headword,
      meaningVi: w.meaningVi,
      partOfSpeech: w.partOfSpeech,
      isCorrect: false,
    }));

    const correctItem: DistractorOption = {
      headword: currentTargetAnswer,
      meaningVi: currentWord.meaningVi,
      partOfSpeech: currentWord.partOfSpeech,
      isCorrect: true,
    };

    const combined = shuffleArray([correctItem, ...distractorItems]);
    setOptions(combined);
    setEliminatedOptions([]);
    setHintLevel(0);
    setTypedInput("");
    setIsAnswered(false);
    setIsCorrect(false);
    setSelectedWord("");
  }, [currentIndex, currentWord, cloze.answer, eligibleWords]);

  // Focus input on typing mode change or new question
  useEffect(() => {
    if (playMode === "typing" && !isAnswered) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [playMode, currentIndex, isAnswered]);

  // Handle Hint activation
  const handleUseHint = () => {
    if (isAnswered || hintLevel >= 3 || !currentWord) return;

    if (hintLevel === 0) {
      // Hint 1: First letter & length
      setHintLevel(1);
    } else if (hintLevel === 1) {
      // Hint 2: Vietnamese meaning & Part of speech
      setHintLevel(2);
    } else if (hintLevel === 2) {
      // Hint 3: 50:50 (eliminate 2 wrong options in Quiz mode)
      setHintLevel(3);
      if (playMode === "quiz") {
        const wrongOpts = options.filter((o) => !o.isCorrect);
        const toEliminate = shuffleArray(wrongOpts)
          .slice(0, 2)
          .map((o) => o.headword);
        setEliminatedOptions(toEliminate);
      }
    }
  };

  // Submit Answer
  const handleSubmitAnswer = (answerText: string) => {
    if (isAnswered || !currentWord || isGameOver) return;

    const trimmed = answerText.trim();
    if (!trimmed) return;

    setSelectedWord(trimmed);
    setIsAnswered(true);

    const cleanInput = trimmed.toLowerCase();
    const cleanAnswer = cloze.answer.trim().toLowerCase();
    const cleanHeadword = currentWord.headword.trim().toLowerCase();

    const matched = cleanInput === cleanAnswer || cleanInput === cleanHeadword;
    setIsCorrect(matched);

    let nextLives = lives;
    if (matched) {
      playResultFeedback(currentWord, true);
      setCorrectCount((c) => c + 1);

      // Points calculation based on hint usage
      // Base: 100 -> 1 hint: 75 -> 2 hints: 50 -> 3 hints: 30
      let basePoints = 100;
      if (hintLevel === 1) basePoints = 75;
      else if (hintLevel === 2) basePoints = 50;
      else if (hintLevel === 3) basePoints = 30;

      const streakBonus = streak * 15;
      const earned = basePoints + streakBonus;
      setScore((s) => s + earned);
      setStreak((s) => s + 1);
    } else {
      playResultFeedback(currentWord, false);
      setStreak(0);
      nextLives = lives - 1;
      setLives(nextLives);
    }

    // If lives reach 0, mark game over
    if (nextLives <= 0) {
      setIsGameOver(true);
      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        const total = eligibleWords.length;
        const finalAccuracy = Math.round((correctCount / (currentIndex + 1)) * 100);
        onFinishRef.current({
          score,
          accuracy: finalAccuracy,
          total,
        });
      }
    } else {
      // Focus the Next Question button for fast keyboard accessibility
      setTimeout(() => nextButtonRef.current?.focus(), 200);
    }
  };

  // Proceed to Next Question
  const handleNextQuestion = () => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      // Finished all questions!
      if (onFinishRef.current && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        const total = eligibleWords.length;
        const finalAccuracy = Math.round(((correctCount + (isCorrect ? 1 : 0)) / total) * 100);
        onFinishRef.current({
          score,
          accuracy: finalAccuracy,
          total,
        });
      }
    }
  };

  // Keyboard shortcut listener:
  // - When answered: Enter or Space triggers Next Question
  // - In Quiz mode before answering: keys 1-4 or A-D select options
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOver) return;

      if (isAnswered) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNextQuestion();
        }
        return;
      }

      if (playMode === "quiz") {
        const key = e.key.toUpperCase();
        let optIndex = -1;
        if (["1", "2", "3", "4"].includes(e.key)) {
          optIndex = parseInt(e.key, 10) - 1;
        } else if (["A", "B", "C", "D"].includes(key)) {
          optIndex = ["A", "B", "C", "D"].indexOf(key);
        }

        if (optIndex >= 0 && optIndex < options.length) {
          const opt = options[optIndex];
          if (!eliminatedOptions.includes(opt.headword)) {
            e.preventDefault();
            handleSubmitAnswer(opt.headword);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnswered, isGameOver, playMode, options, eliminatedOptions, currentIndex]);

  // Restart Handler
  const handleRestart = () => {
    setLives(MAX_LIVES);
    setIsGameOver(false);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setIsAnswered(false);
    setIsCorrect(false);
    setTypedInput("");
    setSelectedWord("");
    setEliminatedOptions([]);
    setHintLevel(0);
    hasFinishedRef.current = false;
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-slate-500 bg-white/50 dark:bg-slate-900/50">
        <BookOpen className="size-12 mx-auto mb-3 text-slate-400" />
        <p className="font-semibold text-base">
          Bộ từ vựng này không có đủ câu ngữ cảnh thích hợp để tạo bài tập Fill in the Blank.
        </p>
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-gradient-to-b from-rose-50/70 to-white dark:from-rose-950/20 dark:to-slate-900 p-8 sm:p-10 text-center space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="w-20 h-20 rounded-3xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-lg shadow-rose-500/20">
          <Skull className="size-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">
            Hết Trái Tim Cơ Hội!
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Bạn đã dùng hết {MAX_LIVES} lượt trái tim. Việc học từ vựng qua ngữ cảnh cần sự chú ý tới cụm collocation và ý nghĩa câu. Hãy thử lại để ghi nhớ sâu hơn nhé!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto py-2">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-xs text-slate-500 block font-medium">Điểm số</span>
            <strong className="text-lg font-black text-primary">{score}</strong>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-xs text-slate-500 block font-medium">Đúng</span>
            <strong className="text-lg font-black text-emerald-600">
              {correctCount} / {currentIndex + 1}
            </strong>
          </div>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-rose-500/25 transition-all hover:scale-105 active:scale-95"
          >
            <RotateCcw className="size-4" /> Thử lại ngay
          </button>
        </div>
      </div>
    );
  }

  // First letter representation for Hint 1
  const wordAnswer = cloze.answer || currentWord.headword;
  const hint1Pattern =
    wordAnswer.length > 2
      ? `${wordAnswer[0].toUpperCase()} ${" _ ".repeat(wordAnswer.length - 2)} ${wordAnswer[wordAnswer.length - 1].toLowerCase()}`
      : `${wordAnswer[0].toUpperCase()} _`;

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden transition-all">
      {/* Top Bar: Progress, Mode Toggle, Hearts, Score */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Progress & Badge */}
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              Câu {currentIndex + 1} / {eligibleWords.length}
            </span>
            {currentWord.partOfSpeech && (
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {formatPartOfSpeech(currentWord.partOfSpeech)}
              </span>
            )}
            {currentWord.cefrLevel && (
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md text-[11px] font-black uppercase bg-primary/10 text-primary border border-primary/20">
                {currentWord.cefrLevel}
              </span>
            )}
          </div>

          {/* Mode Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700">
            <button
              type="button"
              disabled={isAnswered}
              onClick={() => setPlayMode("quiz")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                playMode === "quiz"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <MousePointerClick className="size-3.5" />
              <span>Trắc nghiệm</span>
            </button>
            <button
              type="button"
              disabled={isAnswered}
              onClick={() => setPlayMode("typing")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                playMode === "typing"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Keyboard className="size-3.5" />
              <span>Tự gõ từ</span>
            </button>
          </div>

          {/* Lives & Streak & Score */}
          <div className="flex items-center gap-3">
            {streak > 1 && (
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-black bg-amber-500/10 text-amber-600 border border-amber-500/20 animate-pulse">
                <Flame className="size-3.5 fill-amber-500" />
                {streak}x
              </span>
            )}
            <div className="flex items-center gap-1" title={`${lives} lượt thử còn lại`}>
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <Heart
                  key={i}
                  className={`size-4 sm:size-4.5 transition-all duration-300 ${
                    i < lives
                      ? "text-rose-500 fill-rose-500 scale-100 drop-shadow-xs"
                      : "text-slate-300 dark:text-slate-700 scale-85 opacity-50"
                  }`}
                />
              ))}
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-medium block">Điểm</span>
              <span className="text-sm font-black text-primary">{score}</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-300 rounded-full"
            style={{ width: `${((currentIndex + 1) / eligibleWords.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="p-5 sm:p-8 space-y-6">
        {/* Context Cloze Sentence Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-slate-50/80 to-slate-100/50 dark:from-slate-800/40 dark:to-slate-800/20 border border-slate-200/80 dark:border-slate-800 shadow-inner space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 dark:text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="size-4 text-teal-500" />
              Ngữ cảnh câu (TOEIC / IELTS Context)
            </span>
            <span className="text-slate-400">
              {playMode === "quiz" ? "Chọn 1 trong 4 từ" : "Gõ từ chính xác vào ô"}
            </span>
          </div>

          {/* The Sentence with Cloze Gap */}
          <div className="text-lg sm:text-2xl font-bold text-slate-800 dark:text-slate-100 leading-relaxed text-center py-2 sm:py-4">
            <span>{cloze.before}</span>

            {/* If Answered: show result badge */}
            {isAnswered ? (
              <span
                className={`inline-block px-3.5 py-1.5 mx-1.5 rounded-xl border-2 font-black transition-all ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 ring-4 ring-emerald-400/20 shadow-md"
                    : "border-rose-500 bg-rose-100/70 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 ring-4 ring-rose-400/20 line-through shadow-md"
                }`}
              >
                {selectedWord || currentWord.headword}
              </span>
            ) : playMode === "typing" ? (
              /* Typing mode: Input inside or right at the blank */
              <span className="inline-block mx-1.5 align-middle">
                <input
                  ref={inputRef}
                  type="text"
                  value={typedInput}
                  disabled={isAnswered}
                  onChange={(e) => setTypedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSubmitAnswer(typedInput);
                    }
                  }}
                  placeholder={hintLevel >= 1 ? `${wordAnswer[0]}...` : "nhập từ..."}
                  className="px-3.5 py-1 text-center font-black text-lg sm:text-xl rounded-xl border-2 border-dashed border-teal-500 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 focus:outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-500/20 w-36 sm:w-48 shadow-inner"
                  autoComplete="off"
                  spellCheck="false"
                />
              </span>
            ) : (
              /* Quiz mode: Dashed blank indicator */
              <span className="inline-block px-4 py-1 mx-1.5 rounded-xl border-2 border-dashed border-teal-500 text-teal-600 dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/30 min-w-[120px] font-black animate-pulse">
                {hintLevel >= 1 ? hint1Pattern : "________"}
              </span>
            )}

            <span>{cloze.after}</span>
          </div>

          {/* Hint Status Bar */}
          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAnswered || hintLevel >= 3}
                onClick={handleUseHint}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  hintLevel >= 3
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-200 dark:border-slate-700"
                    : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 hover:scale-105 active:scale-95 shadow-xs"
                }`}
              >
                <Lightbulb className="size-3.5 text-amber-500 fill-amber-500" />
                <span>
                  {hintLevel === 0 && "Gợi ý 1: Chữ cái đầu (-25đ)"}
                  {hintLevel === 1 && "Gợi ý 2: Nghĩa từ (-50đ)"}
                  {hintLevel === 2 && (playMode === "quiz" ? "Gợi ý 3: 50:50 (-70đ)" : "Gợi ý 3: Mở thêm ký tự (-70đ)")}
                  {hintLevel === 3 && "Đã mở tối đa gợi ý"}
                </span>
              </button>

              {hintLevel >= 1 && (
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  Ký tự: <code className="font-bold text-teal-600 dark:text-teal-400">{hint1Pattern}</code> ({wordAnswer.length} chữ cái)
                </span>
              )}

              {hintLevel >= 2 && (
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  Nghĩa: <strong className="text-amber-600 dark:text-amber-400">{currentWord.meaningVi}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <VocabAudioButton word={currentWord} compact />
              <span className="text-xs text-slate-400 font-medium">
                {formatIpa(currentWord)}
              </span>
            </div>
          </div>
        </div>

        {/* Input Area: Mode specific */}
        {!isAnswered && (
          <div>
            {playMode === "quiz" ? (
              /* Quiz 4 Options Grid */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Chọn từ phù hợp nhất với ngữ cảnh câu:
                  </p>
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                    (Phím tắt 1-4 hoặc A-D)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {options.map((opt, idx) => {
                    const isEliminated = eliminatedOptions.includes(opt.headword);
                    const labelLetter = ["A", "B", "C", "D"][idx] || `${idx + 1}`;

                    return (
                      <button
                        key={opt.headword + idx}
                        type="button"
                        disabled={isEliminated}
                        onClick={() => handleSubmitAnswer(opt.headword)}
                        className={`group flex items-center justify-between p-4 rounded-2xl border-2 text-left font-bold transition-all duration-150 cursor-pointer select-none active:scale-[0.98] ${
                          isEliminated
                            ? "opacity-35 bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 cursor-not-allowed line-through text-slate-400"
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 hover:shadow-md hover:scale-[1.01]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center group-hover:bg-teal-500 group-hover:text-white transition-colors">
                            {labelLetter}
                          </span>
                          <div>
                            <span className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 block">
                              {opt.headword}
                            </span>
                            {opt.partOfSpeech && (
                              <span className="text-[11px] text-slate-400 font-medium">
                                {formatPartOfSpeech(opt.partOfSpeech)}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="text-xs font-semibold text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                          Chọn ↵
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Typing Submit Bar */
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <div className="w-full sm:max-w-md relative">
                  <input
                    type="text"
                    value={typedInput}
                    onChange={(e) => setTypedInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmitAnswer(typedInput);
                    }}
                    placeholder="Gõ từ vựng tiếng Anh vào đây..."
                    className="w-full px-5 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:border-teal-500 focus:ring-4 focus:ring-teal-500/20 outline-none shadow-sm transition-all"
                  />
                  {typedInput && (
                    <button
                      type="button"
                      onClick={() => setTypedInput("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!typedInput.trim()}
                  onClick={() => handleSubmitAnswer(typedInput)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base cursor-pointer shadow-lg shadow-teal-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  <Send className="size-4" />
                  <span>Kiểm tra</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Detailed Explanatory Feedback Panel (Shown after answering) */}
        {isAnswered && (
          <div
            className={`rounded-3xl border-2 p-5 sm:p-7 space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-200 ${
              isCorrect
                ? "border-emerald-300 dark:border-emerald-800/80 bg-gradient-to-b from-emerald-50/70 to-white dark:from-emerald-950/30 dark:to-slate-900"
                : "border-rose-300 dark:border-rose-800/80 bg-gradient-to-b from-rose-50/70 to-white dark:from-rose-950/30 dark:to-slate-900"
            }`}
          >
            {/* Header: Result status + Next Button */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    isCorrect
                      ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                      : "bg-rose-500 text-white shadow-md shadow-rose-500/30"
                  }`}
                >
                  {isCorrect ? <CheckCircle2 className="size-7" /> : <XCircle className="size-7" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4
                      className={`text-lg font-black ${
                        isCorrect
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {isCorrect ? "Chính xác! Hoàn thành xuất sắc 🎉" : "Chưa chính xác! Cùng xem giải thích nhé"}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    {isCorrect
                      ? `+${100 - (hintLevel === 1 ? 25 : hintLevel === 2 ? 50 : hintLevel === 3 ? 70 : 0) + streak * 15} điểm (${hintLevel > 0 ? `đã dùng ${hintLevel} gợi ý` : "không cần gợi ý"})`
                      : `Bị trừ 1 trái tim cơ hội. Còn lại ${lives} tim.`}
                  </p>
                </div>
              </div>

              {/* Next Question CTA Button */}
              <button
                ref={nextButtonRef}
                type="button"
                onClick={handleNextQuestion}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-teal-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <span>
                  {currentIndex + 1 < eligibleWords.length ? "Câu tiếp theo" : "Xem tổng kết"}
                </span>
                <ArrowRight className="size-4" />
                <span className="text-[11px] opacity-75 font-normal ml-1 hidden md:inline">
                  (Enter ↵)
                </span>
              </button>
            </div>

            {/* Explanation Body */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Word & Meaning & Full Sentence */}
              <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-slate-900 dark:text-white">
                      {currentWord.headword}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {formatIpa(currentWord)}
                    </span>
                    <VocabAudioButton word={currentWord} compact />
                  </div>
                  <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                    {formatPartOfSpeech(currentWord.partOfSpeech)}
                  </span>
                </div>

                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Định nghĩa: <span className="font-bold text-teal-700 dark:text-teal-300">{currentWord.meaningVi}</span>
                </p>

                {sentenceTranslation && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 italic">
                    <span className="font-bold not-italic text-slate-500 block mb-0.5">
                      Dịch câu:
                    </span>
                    &ldquo;{sentenceTranslation}&rdquo;
                  </div>
                )}
              </div>

              {/* Right Column: Collocation & Context Analysis */}
              <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
                  Ngữ cảnh & Collocation (Cách dùng từ)
                </span>

                {matchingCollocation ? (
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-xs font-black">
                      <Sparkles className="size-3 text-teal-500" />
                      Cụm từ: {matchingCollocation.collocation}
                    </div>
                    {matchingCollocation.meaningVi && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Nghĩa cụm: <strong>{matchingCollocation.meaningVi}</strong>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Từ <strong className="text-teal-600 dark:text-teal-300">&ldquo;{currentWord.headword}&rdquo;</strong> là từ vựng chính xác điền vào chỗ trống để tạo nên cấu trúc câu hoàn chỉnh và đúng sắc thái ngữ nghĩa.
                  </p>
                )}

                {/* If User was wrong: Contrast chosen vs correct */}
                {!isCorrect && (
                  <div className="pt-2 border-t border-rose-100 dark:border-rose-900/40 text-xs space-y-1">
                    <p className="text-rose-600 dark:text-rose-400 font-semibold">
                      Bạn đã chọn / gõ: <span className="font-mono font-bold line-through">{selectedWord}</span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 leading-normal">
                      Trong ngữ cảnh câu trên, từ <strong className="text-slate-700 dark:text-slate-200">{currentWord.headword}</strong> mang nghĩa &ldquo;{currentWord.meaningVi}&rdquo; là đáp án duy nhất phù hợp với các cụm từ liền kề.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
