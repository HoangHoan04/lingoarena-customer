"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import VocabWordImage from "@/components/vocabulary/VocabWordImage";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Delete,
  Eye,
  Flame,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Lock,
  MoveHorizontal,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";
import { shuffleArray } from "../games.config";

type DifficultyFilter = "ALL" | "EASY" | "MEDIUM" | "HARD";

interface LetterItem {
  id: number;
  char: string;
  used: boolean;
}

interface PlacedSlot {
  trayId: number;
  char: string;
  isLocked?: boolean;
}

export default function WordScrambleGame({ words, onFinish }: GameProps) {
  // 1. Filter eligible words (>= 3 chars, purely alphabetical)
  const baseWords = useMemo(
    () =>
      words.filter(
        (w) =>
          w.headword &&
          /^[a-zA-Z]+$/.test(w.headword.trim()) &&
          w.headword.trim().length >= 3 &&
          (w.meaningVi || w.definitionVi || w.definitionEn),
      ),
    [words],
  );

  // Settings
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("ALL");
  const [autoCheck, setAutoCheck] = useState(true);

  // Filter words by difficulty
  const eligibleWords = useMemo(() => {
    if (difficulty === "EASY") {
      const filtered = baseWords.filter((w) => w.headword.trim().length <= 5);
      return filtered.length > 0 ? filtered : baseWords;
    }
    if (difficulty === "MEDIUM") {
      const filtered = baseWords.filter(
        (w) => w.headword.trim().length >= 6 && w.headword.trim().length <= 7,
      );
      return filtered.length > 0 ? filtered : baseWords;
    }
    if (difficulty === "HARD") {
      const filtered = baseWords.filter((w) => w.headword.trim().length >= 8);
      return filtered.length > 0 ? filtered : baseWords;
    }
    return baseWords;
  }, [baseWords, difficulty]);

  // Game state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lettersTray, setLettersTray] = useState<LetterItem[]>([]);
  const [placedSlots, setPlacedSlots] = useState<(PlacedSlot | null)[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctWordsCount, setCorrectWordsCount] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showMeaningInHard, setShowMeaningInHard] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Dragging state
  const [draggedItem, setDraggedItem] = useState<{
    source: "tray" | "slot";
    index: number;
    trayId?: number;
    char?: string;
  } | null>(null);

  const currentWord = eligibleWords[currentIndex];
  const targetWord = useMemo(
    () => (currentWord?.headword || "").trim().toUpperCase(),
    [currentWord],
  );

  // Smart Scrambler: Guarantee the letters are rearranged (never identical to target)
  const generateScrambledTray = useCallback((wordStr: string): LetterItem[] => {
    const chars = wordStr.split("").map((char, index) => ({
      id: index,
      char,
      used: false,
    }));

    if (wordStr.length <= 1) return chars;

    let shuffled = shuffleArray([...chars]);
    let attempts = 0;

    // Check if shuffled sequence equals original string
    while (
      shuffled.map((c) => c.char).join("") === wordStr &&
      attempts < 15
    ) {
      shuffled = shuffleArray([...chars]);
      attempts++;
    }

    // If still matching after random attempts (e.g. short word with duplicates), force-swap 2 distinct characters
    if (shuffled.map((c) => c.char).join("") === wordStr) {
      for (let i = 0; i < shuffled.length; i++) {
        for (let j = i + 1; j < shuffled.length; j++) {
          if (shuffled[i].char !== shuffled[j].char) {
            const temp = shuffled[i];
            shuffled[i] = shuffled[j];
            shuffled[j] = temp;
            break;
          }
        }
      }
    }

    return shuffled;
  }, []);

  // Initialize state when word or index changes
  useEffect(() => {
    if (!targetWord) return;

    const tray = generateScrambledTray(targetWord);
    setLettersTray(tray);
    setPlacedSlots(new Array(targetWord.length).fill(null));
    setIsSolved(false);
    setIsWrong(false);
    setHintsUsed(0);
    setShowMeaningInHard(false);
    setFeedback(null);
  }, [currentIndex, targetWord, generateScrambledTray]);

  // Check victory when all eligible words are done
  const handleNextWord = useCallback(() => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
      if (onFinish) {
        onFinish({
          score: score + (isSolved ? 50 : 0),
          accuracy: Math.round(
            ((correctWordsCount + (isSolved ? 1 : 0)) /
              Math.max(eligibleWords.length, 1)) *
              100,
          ),
          total: eligibleWords.length,
        });
      }
    }
  }, [currentIndex, eligibleWords.length, onFinish, score, isSolved, correctWordsCount]);

  // Place a tray letter into the first available empty slot
  const handleSelectTrayLetter = useCallback(
    (item: LetterItem) => {
      if (item.used || isSolved) return;

      const firstEmptyIndex = placedSlots.findIndex((slot) => slot === null);
      if (firstEmptyIndex === -1) return;

      const newSlots = [...placedSlots];
      newSlots[firstEmptyIndex] = {
        trayId: item.id,
        char: item.char,
        isLocked: false,
      };

      setPlacedSlots(newSlots);
      setLettersTray((tray) =>
        tray.map((entry) =>
          entry.id === item.id ? { ...entry, used: true } : entry,
        ),
      );
      setIsWrong(false);
    },
    [isSolved, placedSlots],
  );

  // Recall a placed letter back to tray
  const handleRecallSlot = useCallback(
    (slotIndex: number) => {
      if (isSolved) return;
      const slot = placedSlots[slotIndex];
      if (!slot || slot.isLocked) return;

      const newSlots = [...placedSlots];
      newSlots[slotIndex] = null;
      setPlacedSlots(newSlots);

      setLettersTray((tray) =>
        tray.map((entry) =>
          entry.id === slot.trayId ? { ...entry, used: false } : entry,
        ),
      );
      setIsWrong(false);
    },
    [isSolved, placedSlots],
  );

  // Recall the last placed non-locked letter
  const handleRecallLast = useCallback(() => {
    if (isSolved) return;
    for (let i = placedSlots.length - 1; i >= 0; i--) {
      const slot = placedSlots[i];
      if (slot && !slot.isLocked) {
        handleRecallSlot(i);
        break;
      }
    }
  }, [handleRecallSlot, isSolved, placedSlots]);

  // Clear all non-locked letters
  const handleResetAll = useCallback(() => {
    if (isSolved) return;
    const recalledTrayIds: number[] = [];
    const newSlots = placedSlots.map((slot) => {
      if (slot && !slot.isLocked) {
        recalledTrayIds.push(slot.trayId);
        return null;
      }
      return slot;
    });

    setPlacedSlots(newSlots);
    setLettersTray((tray) =>
      tray.map((entry) =>
        recalledTrayIds.includes(entry.id) ? { ...entry, used: false } : entry,
      ),
    );
    setIsWrong(false);
  }, [isSolved, placedSlots]);

  // Reshuffle tray letters
  const handleReshuffleTray = useCallback(() => {
    if (isSolved) return;
    setLettersTray((tray) => {
      const unused = tray.filter((t) => !t.used);
      const shuffledUnused = shuffleArray(unused);
      let unusedIndex = 0;
      return tray.map((item) => {
        if (!item.used) {
          const replacement = shuffledUnused[unusedIndex++];
          return replacement;
        }
        return item;
      });
    });
  }, [isSolved]);

  // Core Word Verification Logic
  const verifySpelling = useCallback(() => {
    if (!targetWord || isSolved) return;

    const isFull = placedSlots.every((slot) => slot !== null);
    if (!isFull) {
      setFeedback({
        type: "info",
        message: "Hãy xếp đủ tất cả các chữ cái vào ô trống trước khi kiểm tra!",
      });
      return;
    }

    // Check string match (Crucial: checks spelled letters, immune to duplicate letter ID issues)
    const spelled = placedSlots.map((slot) => slot?.char || "").join("");

    if (spelled === targetWord) {
      // SUCCESS!
      setIsSolved(true);
      setIsWrong(false);
      playSuccessSound();
      if (currentWord) {
        pronounceWord(currentWord, "us");
      }

      const basePoints =
        difficulty === "HARD" ? 60 : difficulty === "MEDIUM" ? 40 : 25;
      const hintDeduction = hintsUsed * 10;
      const streakBonus = streak * 5;
      const earned = Math.max(10, basePoints - hintDeduction + streakBonus);

      setScore((s) => s + earned);
      setStreak((s) => {
        const next = s + 1;
        setMaxStreak((m) => Math.max(m, next));
        return next;
      });
      setCorrectWordsCount((c) => c + 1);

      setFeedback({
        type: "success",
        message: `🎉 Chính xác! Bạn đã ghép đúng từ "${targetWord}" (+${earned} điểm)!`,
      });

      // Auto advance after 1.2 seconds
      setTimeout(() => {
        handleNextWord();
      }, 1200);
    } else {
      // WRONG ORDER!
      setIsWrong(true);
      playErrorSound();
      setStreak(0);
      setFeedback({
        type: "error",
        message: `Chưa đúng! Từ ghép được "${spelled}" chưa chính xác. Hãy gỡ bớt chữ và sắp xếp lại nhé!`,
      });

      setTimeout(() => {
        setIsWrong(false);
      }, 700);
    }
  }, [
    currentWord,
    difficulty,
    handleNextWord,
    hintsUsed,
    isSolved,
    placedSlots,
    streak,
    targetWord,
  ]);

  // Auto-check effect when all slots are filled
  useEffect(() => {
    if (!autoCheck || isSolved || !targetWord) return;

    const isFull =
      placedSlots.length === targetWord.length &&
      placedSlots.every((slot) => slot !== null);

    if (isFull) {
      verifySpelling();
    }
  }, [autoCheck, isSolved, placedSlots, targetWord, verifySpelling]);

  // Physical Keyboard Listener (A-Z, Backspace, Enter, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (isSolved || isCompleted) return;

      const key = e.key.toUpperCase();

      // A-Z keys: find matching unused letter in tray
      if (/^[A-Z]$/.test(key)) {
        e.preventDefault();
        const availableItem = lettersTray.find(
          (item) => !item.used && item.char === key,
        );
        if (availableItem) {
          handleSelectTrayLetter(availableItem);
        } else {
          // Play quick subtle error feedback
          setFeedback({
            type: "info",
            message: `Khay không còn chữ cái '${key}' chưa sử dụng!`,
          });
        }
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleRecallLast();
      } else if (e.key === "Enter") {
        e.preventDefault();
        verifySpelling();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleResetAll();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleRecallLast,
    handleResetAll,
    handleSelectTrayLetter,
    isCompleted,
    isSolved,
    lettersTray,
    verifySpelling,
  ]);

  // Hint 1: Reveal & Lock the first letter
  const handleRevealFirstLetter = useCallback(() => {
    if (isSolved || placedSlots[0]?.isLocked) return;

    const firstChar = targetWord[0];
    // Find an unused tray letter matching firstChar, or grab the already placed one
    let targetTrayItem = lettersTray.find(
      (item) => !item.used && item.char === firstChar,
    );

    const newSlots = [...placedSlots];
    const newTray = [...lettersTray];

    // If no unused, recall whoever is occupying slot 0
    if (newSlots[0]) {
      const recalledId = newSlots[0].trayId;
      const trayIdx = newTray.findIndex((t) => t.id === recalledId);
      if (trayIdx !== -1) newTray[trayIdx].used = false;
    }

    // Now find again
    targetTrayItem = newTray.find(
      (item) => !item.used && item.char === firstChar,
    );
    if (!targetTrayItem) {
      // Find from another slot and swap
      const otherSlotIdx = newSlots.findIndex(
        (s, idx) => idx !== 0 && s?.char === firstChar && !s.isLocked,
      );
      if (otherSlotIdx !== -1 && newSlots[otherSlotIdx]) {
        targetTrayItem = newTray.find(
          (t) => t.id === newSlots[otherSlotIdx]!.trayId,
        );
        newSlots[otherSlotIdx] = null;
      }
    }

    if (targetTrayItem) {
      targetTrayItem.used = true;
      newSlots[0] = {
        trayId: targetTrayItem.id,
        char: firstChar,
        isLocked: true,
      };

      setPlacedSlots(newSlots);
      setLettersTray(newTray);
      setHintsUsed((h) => h + 1);
      setScore((s) => Math.max(0, s - 10));
      setFeedback({
        type: "info",
        message: `Đã khóa đúng chữ cái đầu tiên '${firstChar}' (-10 điểm)!`,
      });
    }
  }, [isSolved, lettersTray, placedSlots, targetWord]);

  // Hint 2: Suggest next correct letter
  const handleSuggestNextLetter = useCallback(() => {
    if (isSolved) return;

    // Find first empty or incorrect slot
    let targetIndex = -1;
    for (let i = 0; i < targetWord.length; i++) {
      if (!placedSlots[i] || placedSlots[i]!.char !== targetWord[i]) {
        targetIndex = i;
        break;
      }
    }

    if (targetIndex === -1) return;

    const neededChar = targetWord[targetIndex];
    const newSlots = [...placedSlots];
    const newTray = [...lettersTray];

    // If current slot at targetIndex has a wrong letter, release it
    if (newSlots[targetIndex]) {
      const oldTrayId = newSlots[targetIndex]!.trayId;
      const oldTrayIdx = newTray.findIndex((t) => t.id === oldTrayId);
      if (oldTrayIdx !== -1) newTray[oldTrayIdx].used = false;
      newSlots[targetIndex] = null;
    }

    // Find neededChar among unused tray items or from a wrong later slot
    let sourceTrayItem = newTray.find(
      (item) => !item.used && item.char === neededChar,
    );

    if (!sourceTrayItem) {
      // Borrow from another slot
      const otherIdx = newSlots.findIndex(
        (s, idx) => idx !== targetIndex && s?.char === neededChar && !s.isLocked,
      );
      if (otherIdx !== -1 && newSlots[otherIdx]) {
        sourceTrayItem = newTray.find(
          (t) => t.id === newSlots[otherIdx]!.trayId,
        );
        newSlots[otherIdx] = null;
      }
    }

    if (sourceTrayItem) {
      sourceTrayItem.used = true;
      newSlots[targetIndex] = {
        trayId: sourceTrayItem.id,
        char: neededChar,
        isLocked: true,
      };

      setPlacedSlots(newSlots);
      setLettersTray(newTray);
      setHintsUsed((h) => h + 1);
      setScore((s) => Math.max(0, s - 15));
      setFeedback({
        type: "info",
        message: `Đã khóa chữ cái đúng '${neededChar}' tại vị trí #${targetIndex + 1} (-15 điểm)!`,
      });
    }
  }, [isSolved, lettersTray, placedSlots, targetWord]);

  // Hint 3: Reveal entire answer
  const handleRevealFullAnswer = useCallback(() => {
    if (isSolved) return;

    const newSlots = targetWord.split("").map((char, i) => ({
      trayId: i,
      char,
      isLocked: true,
    }));

    setPlacedSlots(newSlots);
    setLettersTray((tray) => tray.map((item) => ({ ...item, used: true })));
    setIsSolved(true);
    setHintsUsed((h) => h + 3);
    setScore((s) => Math.max(0, s - 25));
    playSuccessSound();
    if (currentWord) {
      pronounceWord(currentWord, "us");
    }

    setFeedback({
      type: "info",
      message: `Đã mở toàn bộ từ "${targetWord}". Hãy ghi nhớ cách viết nhé!`,
    });
  }, [currentWord, isSolved, targetWord]);

  // Drag and drop handlers
  const handleSlotDrop = (targetSlotIndex: number) => {
    if (!draggedItem || isSolved) return;

    if (draggedItem.source === "tray" && draggedItem.trayId !== undefined) {
      const trayItem = lettersTray.find((t) => t.id === draggedItem.trayId);
      if (!trayItem || trayItem.used) return;

      const newSlots = [...placedSlots];
      const newTray = [...lettersTray];

      // If target slot occupied and not locked, return old item to tray
      if (newSlots[targetSlotIndex] && !newSlots[targetSlotIndex]!.isLocked) {
        const oldTrayId = newSlots[targetSlotIndex]!.trayId;
        const oldTrayIdx = newTray.findIndex((t) => t.id === oldTrayId);
        if (oldTrayIdx !== -1) newTray[oldTrayIdx].used = false;
      }

      // Place new item
      newSlots[targetSlotIndex] = {
        trayId: trayItem.id,
        char: trayItem.char,
        isLocked: false,
      };
      const trayIdx = newTray.findIndex((t) => t.id === trayItem.id);
      if (trayIdx !== -1) newTray[trayIdx].used = true;

      setPlacedSlots(newSlots);
      setLettersTray(newTray);
    } else if (draggedItem.source === "slot") {
      const sourceSlotIndex = draggedItem.index;
      if (sourceSlotIndex === targetSlotIndex) return;

      const sourceSlot = placedSlots[sourceSlotIndex];
      const targetSlot = placedSlots[targetSlotIndex];

      if (sourceSlot?.isLocked || targetSlot?.isLocked) return;

      const newSlots = [...placedSlots];
      newSlots[targetSlotIndex] = sourceSlot;
      newSlots[sourceSlotIndex] = targetSlot;

      setPlacedSlots(newSlots);
    }

    setDraggedItem(null);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectWordsCount(0);
    setIsCompleted(false);
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
        <p className="text-slate-500 font-bold">
          Bộ từ vựng này không có đủ từ thích hợp (độ dài $\ge$ 3 chữ cái) để chơi Word Scramble.
        </p>
      </div>
    );
  }

  const ipa = formatIpa(currentWord);
  const isMeaningHidden = difficulty === "HARD" && !showMeaningInHard;

  // Masked example sentence
  const maskedExample = useMemo(() => {
    const raw = currentWord.examples?.[0]?.sentence || "";
    if (!raw) return "";
    const regex = new RegExp(`\\b${targetWord}\\b`, "gi");
    return raw.replace(regex, "_______");
  }, [currentWord, targetWord]);

  return (
    <div className="w-full rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
      {/* 1. Header Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
        {/* Left info badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
            <Shuffle className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Word Scramble
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-xs font-bold text-slate-500">
                Từ {currentIndex + 1} / {eligibleWords.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Sắp xếp lại các chữ cái xáo trộn để tạo thành từ đúng
            </p>
          </div>
        </div>

        {/* Right HUD Controls: Score, Streak & Difficulty */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Difficulty Dropdown / Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
            {(["ALL", "EASY", "MEDIUM", "HARD"] as DifficultyFilter[]).map(
              (lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setDifficulty(lvl);
                    setCurrentIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    difficulty === lvl
                      ? "bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-2xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {lvl === "ALL"
                    ? "Tất cả"
                    : lvl === "EASY"
                      ? "Dễ (3-5)"
                      : lvl === "MEDIUM"
                        ? "Vừa (6-7)"
                        : "Khó (8+)"}
                </button>
              ),
            )}
          </div>

          {/* Streak Combo Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-black">
            <Flame
              className={`size-4 ${streak > 0 ? "text-amber-500 fill-amber-500 animate-pulse" : "text-slate-400"}`}
            />
            <span>{streak} Streak</span>
          </div>

          {/* Score Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-black">
            <Zap className="size-4 text-blue-500 fill-blue-500" />
            <span>{score} Điểm</span>
          </div>
        </div>
      </div>

      {/* Dynamic Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-between border-b transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
              : feedback.type === "error"
                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" && (
              <CheckCircle2 className="size-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            {feedback.type === "error" && (
              <AlertCircle className="size-4.5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            {feedback.type === "info" && (
              <Sparkles className="size-4.5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main Playable Area */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Victory Completion Dialog */}
        {isCompleted && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900 border-2 border-amber-400 dark:border-amber-700/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
              <Trophy className="size-8 fill-current" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-amber-900 dark:text-amber-300">
                Chúc Mừng Bạn Đã Phá Đảo Word Scramble! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Bạn đã sắp xếp thành công toàn bộ {eligibleWords.length} câu đố từ vựng!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Từ giải đúng</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {correctWordsCount}/{eligibleWords.length}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Streak đỉnh nhất</span>
                <strong className="text-base font-black text-amber-600 font-mono">
                  {maxStreak}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Tổng điểm</span>
                <strong className="text-base font-black text-blue-600 font-mono">
                  {score}
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-amber-950 font-black text-sm cursor-pointer shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <RotateCcw className="size-4" />
                <span>Chơi lại ván mới</span>
              </button>
            </div>
          </div>
        )}

        {/* Clue Prompt & Image Card */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3 relative">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Gợi ý nghĩa & ngữ cảnh
            </span>
            <div className="flex items-center gap-2">
              <VocabAudioButton word={currentWord} compact />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            {/* Ảnh minh họa từ vựng (nếu có) */}
            {!isMeaningHidden && currentWord && (
              <VocabWordImage
                word={currentWord}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 relative shadow-sm"
              />
            )}

            <div className="flex-1 text-center sm:text-left space-y-1.5">
              {isMeaningHidden ? (
                <div className="py-2 space-y-2 text-center">
                  <p className="text-sm sm:text-base font-bold text-slate-400 italic">
                    (Đang ở chế độ Thử thách: Nghĩa tiếng Việt & ảnh tạm ẩn để rèn tư duy chính tả)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMeaningInHard(true);
                      setScore((s) => Math.max(0, s - 5));
                      setFeedback({
                        type: "info",
                        message: "Đã mở nghĩa tiếng Việt & ảnh minh họa (-5 điểm)",
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 text-xs font-bold border border-amber-300 dark:border-amber-700 cursor-pointer shadow-2xs transition-all"
                  >
                    <Eye className="size-3.5" />
                    <span>Xem gợi ý nghĩa & hình ảnh (-5đ)</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    {currentWord.meaningVi}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Từ loại:{" "}
                    <strong className="uppercase text-slate-700 dark:text-slate-300">
                      {currentWord.partOfSpeech || "từ vựng"}
                    </strong>{" "}
                    {ipa && `· [${ipa}]`}
                  </p>
                  {maskedExample && (
                    <p className="text-xs text-slate-500 italic mt-1 max-w-xl">
                      &ldquo;{maskedExample}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Target Word Rack (Answer Slots) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 px-2 gap-2">
            <span className="font-bold">
              Ô ghép từ ({placedSlots.filter((s) => s !== null).length}/{targetWord.length} chữ cái):
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRecallLast}
                disabled={isSolved || placedSlots.every((s) => s === null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold transition-all cursor-pointer disabled:opacity-40"
              >
                <Delete className="size-3.5" />
                <span>Gỡ chữ cuối (Backspace)</span>
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                disabled={isSolved || placedSlots.every((s) => s === null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 font-bold transition-all cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="size-3.5" />
                <span>Xóa hết (Esc)</span>
              </button>
            </div>
          </div>

          {/* Slots Container */}
          <div
            className={`flex flex-wrap gap-2 sm:gap-3 justify-center p-4 sm:p-6 rounded-3xl border-2 transition-all min-h-[92px] items-center ${
              isSolved
                ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20 shadow-lg shadow-emerald-500/10"
                : isWrong
                  ? "border-rose-400 bg-rose-500/10 animate-shake"
                  : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30"
            }`}
          >
            {Array.from({ length: targetWord.length }).map((_, index) => {
              const placed = placedSlots[index];
              const isLocked = placed?.isLocked;

              return (
                <div
                  key={index}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={() => handleSlotDrop(index)}
                  onClick={() => placed && handleRecallSlot(index)}
                  draggable={Boolean(placed && !isLocked && !isSolved)}
                  onDragStart={() => {
                    if (placed && !isLocked) {
                      setDraggedItem({
                        source: "slot",
                        index,
                      });
                    }
                  }}
                  className={`w-12 h-15 sm:w-15 sm:h-18 rounded-2xl flex flex-col items-center justify-center font-black text-xl sm:text-3xl transition-all duration-200 select-none relative ${
                    placed
                      ? isSolved
                        ? "bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-md shadow-emerald-500/30 scale-105"
                        : isLocked
                          ? "bg-amber-100 dark:bg-amber-950/80 border-2 border-amber-400 text-amber-900 dark:text-amber-200 shadow-sm"
                          : "bg-white dark:bg-slate-800 border-2 border-primary dark:border-[#7b9bee] text-primary dark:text-[#7b9bee] hover:border-rose-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shadow-md active:scale-95"
                      : "border-2 border-dashed border-slate-300 dark:border-slate-700 bg-transparent text-slate-300"
                  }`}
                  title={
                    placed
                      ? isLocked
                        ? "Chữ cái được khóa bởi gợi ý"
                        : "Nhấp chuột hoặc gõ Backspace để gỡ bỏ"
                      : `Vị trí #${index + 1}`
                  }
                >
                  {isLocked && (
                    <Lock className="size-3 text-amber-600 dark:text-amber-400 absolute top-1.5 right-1.5" />
                  )}
                  <span className="font-mono">{placed ? placed.char : ""}</span>
                  {!placed && (
                    <span className="text-[10px] font-sans text-slate-400 dark:text-slate-600 font-bold">
                      {index + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Source Letter Blocks (Tray) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-2">
            <span className="font-bold">
              Khay chữ cái xáo trộn (Bấm hoặc gõ phím A-Z):
            </span>
            <button
              type="button"
              onClick={handleReshuffleTray}
              disabled={isSolved}
              className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline cursor-pointer font-bold"
            >
              <Shuffle className="size-3" />
              <span>Xáo lại khay</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5 sm:gap-3.5 justify-center py-2">
            {lettersTray.map((entry) => (
              <button
                key={entry.id}
                type="button"
                disabled={entry.used || isSolved}
                onClick={() => handleSelectTrayLetter(entry)}
                draggable={!entry.used && !isSolved}
                onDragStart={() => {
                  setDraggedItem({
                    source: "tray",
                    index: entry.id,
                    trayId: entry.id,
                    char: entry.char,
                  });
                }}
                className={`w-12 h-14 sm:w-15 sm:h-18 rounded-2xl font-black text-xl sm:text-3xl transition-all duration-150 select-none shadow-sm ${
                  entry.used
                    ? "border-2 border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-800/30 text-transparent opacity-20 cursor-default"
                    : "border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:-translate-y-1 active:translate-y-0 active:scale-95 cursor-pointer shadow-md"
                }`}
              >
                <span className="font-mono">{entry.used ? "" : entry.char}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Action Controls & Hint Bar */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Hint system */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Trợ giúp:</span>

            {/* Hint 1: Reveal First */}
            <button
              type="button"
              onClick={handleRevealFirstLetter}
              disabled={isSolved || placedSlots[0]?.isLocked}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 shadow-2xs"
            >
              <KeyRound className="size-3.5 text-amber-500" />
              <span>Chữ cái đầu (-10đ)</span>
            </button>

            {/* Hint 2: Suggest Next */}
            <button
              type="button"
              onClick={handleSuggestNextLetter}
              disabled={isSolved || placedSlots.every((s) => s?.isLocked)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 shadow-2xs"
            >
              <Lightbulb className="size-3.5 text-blue-500" />
              <span>Chữ kế tiếp (-15đ)</span>
            </button>

            {/* Hint 3: Full Reveal */}
            <button
              type="button"
              onClick={handleRevealFullAnswer}
              disabled={isSolved}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 text-xs font-bold transition-all cursor-pointer disabled:opacity-40"
            >
              <Eye className="size-3.5" />
              <span>Hiện đáp án</span>
            </button>
          </div>

          {/* Right: Manual Check / Next Button */}
          <div className="flex items-center gap-2">
            {!isSolved ? (
              <button
                type="button"
                onClick={verifySpelling}
                disabled={placedSlots.some((s) => s === null)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-amber-950 text-xs font-black shadow-md shadow-amber-500/20 cursor-pointer transition-transform hover:scale-102 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Check className="size-4" />
                <span>Kiểm tra từ này</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextWord}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 cursor-pointer transition-transform hover:scale-102 active:scale-95"
              >
                <span>
                  {currentIndex + 1 < eligibleWords.length
                    ? "Từ tiếp theo"
                    : "Xem kết quả"}
                </span>
                <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Bottom instructions badge */}
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-amber-500 shrink-0" />
            <span>
              Mẹo: Bạn có thể gõ trực tiếp từ bàn phím <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-700 border text-[10px] font-mono">A-Z</kbd>, phím <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-700 border text-[10px] font-mono">Backspace</kbd> để gỡ chữ, hoặc kéo thả các khối vào ô trống!
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-400">
              Kiểm tra tự động:
            </span>
            <input
              type="checkbox"
              id="autoCheckToggle"
              checked={autoCheck}
              onChange={(e) => setAutoCheck(e.target.checked)}
              className="accent-amber-500 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
