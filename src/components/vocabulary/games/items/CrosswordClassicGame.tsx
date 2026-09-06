"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playSuccessSound, pronounceWord } from "@/lib/sound";
import type { VocabWord } from "@/types/vocabulary";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Flag,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "../games.config";

const MAX_LIVES = 6;
const GRID_SIZE = 8;

interface Clue {
  num: number;
  direction: "ACROSS" | "DOWN";
  word: string;
  meaningVi: string;
  r: number;
  c: number;
  exampleEn?: string;
  partOfSpeech?: string;
  ipa?: string;
  wordObj?: VocabWord;
}

interface CrosswordBoard {
  id: string;
  title: string;
  theme: string;
  size: number;
  clues: Clue[];
}

/**
 * Thuật toán sinh lưới ô chữ đan xen động (Dynamic Crossword Generator)
 * Tự động sắp xếp và tính toán các điểm giao hợp lệ từ danh sách từ vựng của bài học (words prop)
 */
function generateDynamicCrossword(
  vocabList: VocabWord[],
  seed = 0,
  targetWordsCount = 6,
  gridSize = 14,
): CrosswordBoard | null {
  const eligible = vocabList
    .filter(
      (w) =>
        w.headword &&
        /^[a-zA-Z]{3,8}$/.test(w.headword.trim()) &&
        (w.meaningVi || w.definitionVi || w.definitionEn),
    )
    .map((w) => ({
      ...w,
      cleanWord: w.headword.toUpperCase().trim(),
    }));

  if (eligible.length < 3) return null;

  // Deduplicate theo từ
  const uniqueMap = new Map<string, (typeof eligible)[0]>();
  for (const item of eligible) {
    if (!uniqueMap.has(item.cleanWord)) {
      uniqueMap.set(item.cleanWord, item);
    }
  }
  const uniqueList = Array.from(uniqueMap.values());
  if (uniqueList.length < 3) return null;

  // Sắp xếp ưu tiên từ dài làm từ neo chính
  const sorted = [...uniqueList].sort((a, b) => b.cleanWord.length - a.cleanWord.length);
  const rotated = [
    ...sorted.slice(seed % sorted.length),
    ...sorted.slice(0, seed % sorted.length),
  ];

  for (let attempt = 0; attempt < Math.min(rotated.length, 6); attempt++) {
    const grid: (string | null)[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => null),
    );

    const first = rotated[attempt];
    const startR = Math.floor(gridSize / 3);
    const startC = Math.max(1, Math.floor((gridSize - first.cleanWord.length) / 2));

    for (let i = 0; i < first.cleanWord.length; i++) {
      grid[startR][startC + i] = first.cleanWord[i];
    }

    interface PlacedWord {
      word: string;
      r: number;
      c: number;
      direction: "ACROSS" | "DOWN";
      wordObj: VocabWord;
    }

    const placed: PlacedWord[] = [
      {
        word: first.cleanWord,
        r: startR,
        c: startC,
        direction: "ACROSS",
        wordObj: first,
      },
    ];

    const remaining = rotated.filter((_, idx) => idx !== attempt);

    for (const candidate of remaining) {
      if (placed.length >= targetWordsCount) break;

      let bestPlacement: PlacedWord | null = null;
      let maxScore = -999;

      for (let pIdx = 0; pIdx < placed.length; pIdx++) {
        const p = placed[pIdx];
        const newDir: "ACROSS" | "DOWN" = p.direction === "ACROSS" ? "DOWN" : "ACROSS";

        for (let i = 0; i < candidate.cleanWord.length; i++) {
          const char = candidate.cleanWord[i];

          for (let j = 0; j < p.word.length; j++) {
            if (p.word[j] === char) {
              const interR = p.direction === "ACROSS" ? p.r : p.r + j;
              const interC = p.direction === "ACROSS" ? p.c + j : p.c;

              const newR = newDir === "DOWN" ? interR - i : interR;
              const newC = newDir === "ACROSS" ? interC - i : interC;

              if (newR < 0 || newC < 0) continue;
              if (newDir === "ACROSS" && newC + candidate.cleanWord.length >= gridSize) continue;
              if (newDir === "DOWN" && newR + candidate.cleanWord.length >= gridSize) continue;

              // Ô liền trước từ phải trống
              const preR = newDir === "DOWN" ? newR - 1 : newR;
              const preC = newDir === "ACROSS" ? newC - 1 : newC;
              if (preR >= 0 && preC >= 0 && grid[preR][preC] !== null) continue;

              // Ô liền sau từ phải trống
              const postR = newDir === "DOWN" ? newR + candidate.cleanWord.length : newR;
              const postC = newDir === "ACROSS" ? newC + candidate.cleanWord.length : newC;
              if (postR < gridSize && postC < gridSize && grid[postR][postC] !== null) continue;

              let canPlace = true;
              let intersectionsCount = 0;

              for (let k = 0; k < candidate.cleanWord.length; k++) {
                const curR = newDir === "DOWN" ? newR + k : newR;
                const curC = newDir === "ACROSS" ? newC + k : newC;
                const curChar = candidate.cleanWord[k];

                if (grid[curR][curC] !== null) {
                  if (grid[curR][curC] !== curChar) {
                    canPlace = false;
                    break;
                  }
                  intersectionsCount++;
                } else {
                  if (newDir === "ACROSS") {
                    if (curR > 0 && grid[curR - 1][curC] !== null) {
                      canPlace = false;
                      break;
                    }
                    if (curR < gridSize - 1 && grid[curR + 1][curC] !== null) {
                      canPlace = false;
                      break;
                    }
                  } else {
                    if (curC > 0 && grid[curR][curC - 1] !== null) {
                      canPlace = false;
                      break;
                    }
                    if (curC < gridSize - 1 && grid[curR][curC + 1] !== null) {
                      canPlace = false;
                      break;
                    }
                  }
                }
              }

              if (canPlace && intersectionsCount > 0) {
                const placementScore =
                  intersectionsCount * 12 -
                  Math.abs(newR - gridSize / 2) -
                  Math.abs(newC - gridSize / 2);
                if (placementScore > maxScore) {
                  maxScore = placementScore;
                  bestPlacement = {
                    word: candidate.cleanWord,
                    r: newR,
                    c: newC,
                    direction: newDir,
                    wordObj: candidate,
                  };
                }
              }
            }
          }
        }
      }

      if (bestPlacement) {
        for (let k = 0; k < bestPlacement.word.length; k++) {
          const curR =
            bestPlacement.direction === "DOWN" ? bestPlacement.r + k : bestPlacement.r;
          const curC =
            bestPlacement.direction === "ACROSS" ? bestPlacement.c + k : bestPlacement.c;
          grid[curR][curC] = bestPlacement.word[k];
        }
        placed.push(bestPlacement);
      }
    }

    if (placed.length >= 3) {
      const minR = Math.min(...placed.map((p) => p.r));
      const minC = Math.min(...placed.map((p) => p.c));
      const maxR = Math.max(
        ...placed.map((p) => (p.direction === "DOWN" ? p.r + p.word.length - 1 : p.r)),
      );
      const maxC = Math.max(
        ...placed.map((p) => (p.direction === "ACROSS" ? p.c + p.word.length - 1 : p.c)),
      );

      const normalizedPlaced = placed.map((p) => ({
        ...p,
        r: p.r - minR + 1,
        c: p.c - minC + 1,
      }));

      const finalSize = Math.max(maxR - minR + 3, maxC - minC + 3, 8);

      const cellNumbers = new Map<string, number>();
      let nextNum = 1;
      for (let r = 0; r < finalSize; r++) {
        for (let c = 0; c < finalSize; c++) {
          const startsWord = normalizedPlaced.some((p) => p.r === r && p.c === c);
          if (startsWord) {
            cellNumbers.set(`${r}-${c}`, nextNum++);
          }
        }
      }

      const clues: Clue[] = normalizedPlaced
        .map((p) => ({
          num: cellNumbers.get(`${p.r}-${p.c}`) || 1,
          direction: p.direction,
          word: p.word,
          meaningVi:
            p.wordObj.meaningVi ||
            p.wordObj.definitionVi ||
            p.wordObj.definitionEn ||
            "Từ vựng tiếng Anh",
          partOfSpeech: p.wordObj.partOfSpeech || "noun",
          r: p.r,
          c: p.c,
          exampleEn: p.wordObj.examples?.[0]?.sentence,
          ipa: p.wordObj.ipaUk || p.wordObj.ipaUs || undefined,
          wordObj: p.wordObj,
        }))
        .sort((a, b) => {
          if (a.direction !== b.direction) return a.direction === "ACROSS" ? -1 : 1;
          return a.num - b.num;
        });

      return {
        id: `dynamic-${seed}-${attempt}`,
        title: `Ô Chữ Từ Vựng #${seed + 1}`,
        theme: `Đan xen ${clues.length} từ vựng từ bài học của bạn`,
        size: finalSize,
        clues,
      };
    }
  }

  return null;
}

export default function CrosswordClassicGame({ words, onFinish }: GameProps) {
  const [boardIndex, setBoardIndex] = useState(0);

  // Settings
  const [autoCheck, setAutoCheck] = useState(true);

  // Solved clues set: Set<"ACROSS-1" | "DOWN-2">
  const [solvedClueKeys, setSolvedClueKeys] = useState<Set<string>>(new Set());

  // Toast / Status feedback notification
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Auto-dismiss feedback message after 4.5s
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Cursor & Navigation State
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 1, c: 1 });
  const [activeDirection, setActiveDirection] = useState<"ACROSS" | "DOWN">("ACROSS");

  // Grid Letters: [row][col]
  const [userLetters, setUserLetters] = useState<string[][]>([]);
  const [wrongCells, setWrongCells] = useState<Set<string>>(new Set());

  // Performance Stats
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  const hasFinishedRef = useRef(false);

  // Sinh ô chữ động 100% từ danh sách từ vựng thực tế của bài học (Không dùng mock data)
  const activeBoards = useMemo(() => {
    if (words && words.length >= 2) {
      const generated: CrosswordBoard[] = [];
      for (let s = 0; s < 6; s++) {
        const board = generateDynamicCrossword(words, s);
        if (
          board &&
          !generated.some(
            (b) =>
              b.clues
                .map((c) => c.word)
                .sort()
                .join(",") ===
              board.clues
                .map((c) => c.word)
                .sort()
                .join(","),
          )
        ) {
          generated.push(board);
        }
      }
      return generated;
    }
    return [];
  }, [words]);

  // Current active board
  const currentBoard = useMemo(() => {
    if (activeBoards.length === 0) return null;
    return activeBoards[boardIndex % activeBoards.length];
  }, [activeBoards, boardIndex]);

  // Solution Grid: [row][col] -> expected character
  const solutionGrid = useMemo(() => {
    if (!currentBoard) return [];
    const grid: string[][] = Array.from({ length: currentBoard.size }, () =>
      Array.from({ length: currentBoard.size }, () => ""),
    );

    for (const clue of currentBoard.clues) {
      for (let i = 0; i < clue.word.length; i++) {
        const r = clue.direction === "ACROSS" ? clue.r : clue.r + i;
        const c = clue.direction === "ACROSS" ? clue.c + i : clue.c;
        grid[r][c] = clue.word[i].toUpperCase();
      }
    }
    return grid;
  }, [currentBoard]);

  // Clue numbers lookup: "r-c" -> clue number
  const cellClueNumbers = useMemo(() => {
    const map = new Map<string, number>();
    if (!currentBoard) return map;
    for (const clue of currentBoard.clues) {
      const key = `${clue.r}-${clue.c}`;
      if (!map.has(key)) {
        map.set(key, clue.num);
      }
    }
    return map;
  }, [currentBoard]);

  // Cell to Clues map: "r-c" -> { ACROSS?: Clue, DOWN?: Clue }
  const cellToClues = useMemo(() => {
    const map = new Map<string, { ACROSS?: Clue; DOWN?: Clue }>();
    if (!currentBoard) return map;
    for (const clue of currentBoard.clues) {
      for (let i = 0; i < clue.word.length; i++) {
        const r = clue.direction === "ACROSS" ? clue.r : clue.r + i;
        const c = clue.direction === "ACROSS" ? clue.c + i : clue.c;
        const key = `${r}-${c}`;
        const existing = map.get(key) || {};
        if (clue.direction === "ACROSS") existing.ACROSS = clue;
        if (clue.direction === "DOWN") existing.DOWN = clue;
        map.set(key, existing);
      }
    }
    return map;
  }, [currentBoard]);

  // Active Clue being filled
  const activeClue = useMemo(() => {
    const cluesAtCell = cellToClues.get(`${selectedCell.r}-${selectedCell.c}`);
    if (!cluesAtCell) return null;
    return cluesAtCell[activeDirection] || cluesAtCell[activeDirection === "ACROSS" ? "DOWN" : "ACROSS"] || null;
  }, [cellToClues, selectedCell, activeDirection]);

  // Initialize board state
  const initializeBoard = useCallback(() => {
    if (!currentBoard || currentBoard.clues.length === 0) return;
    setUserLetters(
      Array.from({ length: currentBoard.size }, () =>
        Array.from({ length: currentBoard.size }, () => ""),
      ),
    );
    setSelectedCell({ r: currentBoard.clues[0].r, c: currentBoard.clues[0].c });
    setActiveDirection(currentBoard.clues[0].direction);
    setWrongCells(new Set());
    setSolvedClueKeys(new Set());
    setFeedback(null);
    setScore(0);
    setLives(MAX_LIVES);
    setHintsUsed(0);
    setElapsedSeconds(0);
    setIsCompleted(false);
    setIsGameOver(false);
    hasFinishedRef.current = false;
    setTimeout(() => inputRef.current?.focus(), 150);
  }, [currentBoard]);

  useEffect(() => {
    initializeBoard();
  }, [currentBoard, initializeBoard]);

  // Timer
  useEffect(() => {
    if (isCompleted || isGameOver) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCompleted, isGameOver]);

  // Check if puzzle is fully and correctly completed
  const checkCompletion = useCallback(
    (currentLetters: string[][]) => {
      if (!currentBoard) return false;
      for (let r = 0; r < currentBoard.size; r++) {
        for (let c = 0; c < currentBoard.size; c++) {
          const expected = solutionGrid[r]?.[c];
          if (expected && currentLetters[r]?.[c] !== expected) {
            return false;
          }
        }
      }
      return true;
    },
    [currentBoard, solutionGrid],
  );

  // Advance cursor to next cell in current clue
  const advanceCursor = useCallback(
    (r: number, c: number) => {
      if (!activeClue) return;
      if (activeDirection === "ACROSS") {
        if (c + 1 < activeClue.c + activeClue.word.length) {
          setSelectedCell({ r, c: c + 1 });
        }
      } else {
        if (r + 1 < activeClue.r + activeClue.word.length) {
          setSelectedCell({ r: r + 1, c });
        }
      }
    },
    [activeClue, activeDirection],
  );

  // Move cursor back to previous cell in current clue
  const retreatCursor = useCallback(
    (r: number, c: number) => {
      if (!activeClue) return;
      if (activeDirection === "ACROSS") {
        if (c > activeClue.c) {
          setSelectedCell({ r, c: c - 1 });
        }
      } else {
        if (r > activeClue.r) {
          setSelectedCell({ r: r - 1, c });
        }
      }
    },
    [activeClue, activeDirection],
  );

  // Handle typing a single letter
  const handleInputLetter = useCallback(
    (char: string) => {
      if (isCompleted || isGameOver || !currentBoard) return;
      const { r, c } = selectedCell;
      const expectedChar = solutionGrid[r]?.[c];
      if (!expectedChar) return;

      const upper = char.toUpperCase();
      const nextLetters = userLetters.map((rowArr, rowIdx) =>
        rowIdx === r ? rowArr.map((cell, colIdx) => (colIdx === c ? upper : cell)) : rowArr,
      );
      setUserLetters(nextLetters);

      const nextWrong = new Set(wrongCells);
      const isLetterCorrect = upper === expectedChar;

      // Realtime letter validation
      if (autoCheck) {
        if (!isLetterCorrect) {
          nextWrong.add(`${r}-${c}`);
          playErrorSound();
          setFeedback({
            type: "error",
            message: `Chữ '${upper}' chưa đúng ở ô này!`,
          });
        } else {
          nextWrong.delete(`${r}-${c}`);
        }
      } else {
        nextWrong.delete(`${r}-${c}`);
      }
      setWrongCells(nextWrong);

      // Check all intersecting clues passing through this cell
      const cluesAtCell = cellToClues.get(`${r}-${c}`);
      const cluesToCheck = cluesAtCell
        ? [cluesAtCell[activeDirection], cluesAtCell[activeDirection === "ACROSS" ? "DOWN" : "ACROSS"]].filter(
            (clue): clue is Clue => Boolean(clue),
          )
        : [];

      let newlySolvedClue: Clue | null = null;
      const newlySolvedKeys = new Set(solvedClueKeys);

      for (const clue of cluesToCheck) {
        let isFull = true;
        let isWordMatch = true;
        for (let i = 0; i < clue.word.length; i++) {
          const cr = clue.direction === "ACROSS" ? clue.r : clue.r + i;
          const cc = clue.direction === "ACROSS" ? clue.c + i : clue.c;
          const letter = nextLetters[cr]?.[cc];
          if (!letter) {
            isFull = false;
            break;
          }
          if (letter !== clue.word[i].toUpperCase()) {
            isWordMatch = false;
          }
        }

        const clueKey = `${clue.direction}-${clue.num}`;
        if (isFull) {
          if (isWordMatch) {
            if (!newlySolvedKeys.has(clueKey)) {
              newlySolvedKeys.add(clueKey);
              newlySolvedClue = clue;
              setScore((s) => s + 40);
              playSuccessSound();
              if (clue.wordObj) {
                pronounceWord(clue.wordObj);
              } else {
                pronounceWord({ headword: clue.word, audioUsUrl: "", audioUkUrl: "" });
              }
              setFeedback({
                type: "success",
                message: `🎉 Chính xác! Bạn đã giải đúng từ "${clue.word}" (+40 điểm)!`,
              });
              // Clean any wrong flags for this clue
              for (let i = 0; i < clue.word.length; i++) {
                const cr = clue.direction === "ACROSS" ? clue.r : clue.r + i;
                const cc = clue.direction === "ACROSS" ? clue.c + i : clue.c;
                nextWrong.delete(`${cr}-${cc}`);
              }
              setWrongCells(new Set(nextWrong));
            }
          } else {
            // Full word completed but has wrong letters
            playErrorSound();
            for (let i = 0; i < clue.word.length; i++) {
              const cr = clue.direction === "ACROSS" ? clue.r : clue.r + i;
              const cc = clue.direction === "ACROSS" ? clue.c + i : clue.c;
              if (nextLetters[cr]?.[cc] !== clue.word[i].toUpperCase()) {
                nextWrong.add(`${cr}-${cc}`);
              }
            }
            setWrongCells(new Set(nextWrong));
            setFeedback({
              type: "error",
              message: `❌ Từ "${clue.direction === "ACROSS" ? "Hàng Ngang" : "Hàng Dọc"} #${clue.num}" chưa đúng, có chữ cái sai!`,
            });
          }
        }
      }

      if (newlySolvedClue) {
        setSolvedClueKeys(newlySolvedKeys);
      }

      // Check whole puzzle completion
      if (checkCompletion(nextLetters)) {
        setIsCompleted(true);
        playSuccessSound();
        const earnedScore = Math.max(200, 600 - hintsUsed * 30 - Math.floor(elapsedSeconds / 5));
        setScore(earnedScore);
        setFeedback({
          type: "success",
          message: "🏆 Xuất sắc! Bạn đã giải trọn vẹn toàn bộ ô chữ!",
        });

        if (onFinishRef.current && !hasFinishedRef.current) {
          hasFinishedRef.current = true;
          onFinishRef.current({
            score: earnedScore,
            accuracy: 100,
            total: currentBoard?.clues.length || 0,
          });
        }
        return;
      }

      // If a word was solved, jump to the next unsolved clue
      if (newlySolvedClue) {
        const nextUnsolved = currentBoard.clues.find(
          (cl) => !newlySolvedKeys.has(`${cl.direction}-${cl.num}`),
        );
        if (nextUnsolved) {
          setSelectedCell({ r: nextUnsolved.r, c: nextUnsolved.c });
          setActiveDirection(nextUnsolved.direction);
          return;
        }
      }

      advanceCursor(r, c);
    },
    [
      isCompleted,
      isGameOver,
      currentBoard,
      selectedCell,
      solutionGrid,
      userLetters,
      wrongCells,
      autoCheck,
      cellToClues,
      activeDirection,
      solvedClueKeys,
      checkCompletion,
      hintsUsed,
      elapsedSeconds,
      advanceCursor,
    ],
  );

  // Handle backspace / delete
  const handleDeleteLetter = useCallback(() => {
    if (isCompleted || isGameOver) return;
    const { r, c } = selectedCell;
    if (!solutionGrid[r]?.[c]) return;

    if (userLetters[r]?.[c]) {
      // Clear current cell
      const nextLetters = userLetters.map((rowArr, rowIdx) =>
        rowIdx === r ? rowArr.map((cell, colIdx) => (colIdx === c ? "" : cell)) : rowArr,
      );
      setUserLetters(nextLetters);
      setWrongCells((prev) => {
        const next = new Set(prev);
        next.delete(`${r}-${c}`);
        return next;
      });
      // Clear error feedback if any
      setFeedback((prev) => (prev?.type === "error" ? null : prev));
    } else {
      // Move back and clear
      retreatCursor(r, c);
    }
  }, [isCompleted, isGameOver, selectedCell, solutionGrid, userLetters, retreatCursor]);

  // Click cell handler: toggle direction if clicked again on intersection
  const handleCellClick = (r: number, c: number) => {
    if (!solutionGrid[r][c] || isGameOver) return;

    const cluesAtCell = cellToClues.get(`${r}-${c}`);
    if (!cluesAtCell) return;

    if (selectedCell.r === r && selectedCell.c === c) {
      // Same cell clicked -> toggle direction if intersecting!
      if (cluesAtCell.ACROSS && cluesAtCell.DOWN) {
        setActiveDirection((d) => (d === "ACROSS" ? "DOWN" : "ACROSS"));
      }
    } else {
      // Different cell clicked -> keep current direction if available, else switch
      setSelectedCell({ r, c });
      if (activeDirection === "ACROSS" && !cluesAtCell.ACROSS && cluesAtCell.DOWN) {
        setActiveDirection("DOWN");
      } else if (activeDirection === "DOWN" && !cluesAtCell.DOWN && cluesAtCell.ACROSS) {
        setActiveDirection("ACROSS");
      }
    }

    inputRef.current?.focus();
  };

  // Keyboard navigation & typing listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCompleted || isGameOver || !currentBoard) return;

      const { r, c } = selectedCell;

      if (e.key === "Backspace") {
        e.preventDefault();
        handleDeleteLetter();
      } else if (e.key === " " || e.key === "Tab") {
        e.preventDefault();
        // Toggle direction or jump to next clue
        const cluesAtCell = cellToClues.get(`${r}-${c}`);
        if (cluesAtCell?.ACROSS && cluesAtCell?.DOWN) {
          setActiveDirection((d) => (d === "ACROSS" ? "DOWN" : "ACROSS"));
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (c + 1 < currentBoard.size && solutionGrid[r]?.[c + 1]) {
          setSelectedCell({ r, c: c + 1 });
          setActiveDirection("ACROSS");
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (c - 1 >= 0 && solutionGrid[r]?.[c - 1]) {
          setSelectedCell({ r, c: c - 1 });
          setActiveDirection("ACROSS");
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (r + 1 < currentBoard.size && solutionGrid[r + 1]?.[c]) {
          setSelectedCell({ r: r + 1, c });
          setActiveDirection("DOWN");
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (r - 1 >= 0 && solutionGrid[r - 1]?.[c]) {
          setSelectedCell({ r: r - 1, c });
          setActiveDirection("DOWN");
        }
      } else if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleInputLetter(e.key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCompleted, isGameOver, selectedCell, solutionGrid, cellToClues, currentBoard, handleDeleteLetter, handleInputLetter]);

  // Click on Clue Item in list
  const handleSelectClue = (clue: Clue) => {
    setSelectedCell({ r: clue.r, c: clue.c });
    setActiveDirection(clue.direction);
    inputRef.current?.focus();
  };

  // Hint Tool 1: Reveal Current Cell (-20 pts)
  const handleRevealCell = () => {
    if (isCompleted || isGameOver || !currentBoard) return;
    const { r, c } = selectedCell;
    const correctLetter = solutionGrid[r]?.[c];
    if (!correctLetter) return;

    const nextLetters = userLetters.map((rowArr, rowIdx) =>
      rowIdx === r ? rowArr.map((cell, colIdx) => (colIdx === c ? correctLetter : cell)) : rowArr,
    );
    setUserLetters(nextLetters);
    setHintsUsed((h) => h + 1);
    playSuccessSound();

    setWrongCells((prev) => {
      const next = new Set(prev);
      next.delete(`${r}-${c}`);
      return next;
    });

    setFeedback({
      type: "info",
      message: `Đã mở chữ '${correctLetter}' tại ô này (-20 điểm)`,
    });

    if (checkCompletion(nextLetters)) {
      setIsCompleted(true);
    } else {
      advanceCursor(r, c);
    }
  };

  // Hint Tool 2: Reveal Current Word (-50 pts)
  const handleRevealWord = () => {
    if (!activeClue || isCompleted || isGameOver || !currentBoard) return;

    const nextLetters = userLetters.map((row) => [...row]);
    const nextWrong = new Set(wrongCells);

    for (let i = 0; i < activeClue.word.length; i++) {
      const cr = activeClue.direction === "ACROSS" ? activeClue.r : activeClue.r + i;
      const cc = activeClue.direction === "ACROSS" ? activeClue.c + i : activeClue.c;
      if (nextLetters[cr]) {
        nextLetters[cr][cc] = activeClue.word[i];
        nextWrong.delete(`${cr}-${cc}`);
      }
    }
    setUserLetters(nextLetters);
    setWrongCells(nextWrong);
    setHintsUsed((h) => h + 2);
    playSuccessSound();

    const clueKey = `${activeClue.direction}-${activeClue.num}`;
    setSolvedClueKeys((prev) => new Set([...prev, clueKey]));

    setFeedback({
      type: "info",
      message: `Đã mở toàn bộ từ "${activeClue.word}" (-50 điểm)`,
    });

    if (checkCompletion(nextLetters)) {
      setIsCompleted(true);
    }
  };

  // Check Current Active Word
  const handleCheckCurrentWord = () => {
    if (!activeClue || isCompleted || isGameOver || !currentBoard) return;

    let isFull = true;
    let hasError = false;
    const wordErrors: string[] = [];

    for (let i = 0; i < activeClue.word.length; i++) {
      const cr = activeClue.direction === "ACROSS" ? activeClue.r : activeClue.r + i;
      const cc = activeClue.direction === "ACROSS" ? activeClue.c + i : activeClue.c;
      const letter = userLetters[cr]?.[cc];
      if (!letter) {
        isFull = false;
      } else if (letter !== activeClue.word[i].toUpperCase()) {
        hasError = true;
        wordErrors.push(`${cr}-${cc}`);
      }
    }

    if (!isFull) {
      setFeedback({
        type: "info",
        message: `Từ #${activeClue.num} (${activeClue.direction === "ACROSS" ? "Ngang" : "Dọc"}) vẫn còn ô trống chưa điền!`,
      });
      return;
    }

    if (hasError) {
      playErrorSound();
      setWrongCells((prev) => {
        const next = new Set(prev);
        wordErrors.forEach((k) => next.add(k));
        return next;
      });
      setFeedback({
        type: "error",
        message: `❌ Chưa đúng! Từ #${activeClue.num} có ${wordErrors.length} chữ cái bị sai (đã đánh dấu màu đỏ)!`,
      });
    } else {
      playSuccessSound();
      const clueKey = `${activeClue.direction}-${activeClue.num}`;
      setSolvedClueKeys((prev) => new Set([...prev, clueKey]));
      setFeedback({
        type: "success",
        message: `🎉 Chính xác! Bạn đã giải đúng hoàn toàn từ "${activeClue.word}"!`,
      });
      if (activeClue.wordObj) {
        pronounceWord(activeClue.wordObj);
      }
    }
  };

  // Hint Tool 3: Check and flag errors (-10 pts)
  const handleCheckErrors = () => {
    if (isCompleted || isGameOver || !currentBoard) return;

    const errors = new Set<string>();
    let errorCount = 0;
    let filledCount = 0;

    for (let r = 0; r < currentBoard.size; r++) {
      for (let c = 0; c < currentBoard.size; c++) {
        const expected = solutionGrid[r]?.[c];
        const val = userLetters[r]?.[c];
        if (expected && val) {
          filledCount++;
          if (val !== expected) {
            errors.add(`${r}-${c}`);
            errorCount++;
          }
        }
      }
    }

    setWrongCells(errors);
    setHintsUsed((h) => h + 1);

    if (filledCount === 0) {
      setFeedback({
        type: "info",
        message: "Bạn chưa điền ô chữ nào để kiểm tra!",
      });
      return;
    }

    if (errorCount > 0) {
      playErrorSound();
      const nextLives = lives - 1;
      setLives(nextLives);
      setFeedback({
        type: "error",
        message: `Phát hiện ${errorCount} ô chưa chính xác (đã đánh dấu màu đỏ)!`,
      });
      if (nextLives <= 0) {
        setIsGameOver(true);
      }
    } else {
      playSuccessSound();
      setFeedback({
        type: "success",
        message: `Tuyệt vời! Toàn bộ ${filledCount} ô bạn đã điền đều chính xác 100%!`,
      });
    }
  };

  // Format MM:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Filter Across & Down Clues
  const acrossClues = useMemo(
    () => currentBoard?.clues.filter((c) => c.direction === "ACROSS") || [],
    [currentBoard],
  );
  const downClues = useMemo(
    () => currentBoard?.clues.filter((c) => c.direction === "DOWN") || [],
    [currentBoard],
  );

  // Màn hình thông báo khi chưa đủ từ vựng để tạo ô chữ (Không dùng mock data)
  if (!currentBoard) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4 max-w-lg mx-auto shadow-xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto shadow-md">
          <HelpCircle className="size-8" />
        </div>
        <h3 className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100">
          Chưa đủ từ vựng để tạo ô chữ
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Trò chơi ô chữ đan xen yêu cầu các từ vựng tiếng Anh trong bài học có chữ cái chung để giao nhau trên cùng một lưới. Vui lòng chọn bài học hoặc chủ đề có nhiều từ vựng phong phú hơn!
        </p>
      </div>
    );
  }

  return (
    <div className="w-full rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden transition-all mx-auto">
      {/* Top HUD Header: Topic, Timer, Lives, Score */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Theme badge */}
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {currentBoard.title}
            </span>
            <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
              {currentBoard.theme}
            </span>
            {activeBoards.length > 1 && (
              <button
                type="button"
                onClick={() => setBoardIndex((prev) => prev + 1)}
                title="Đổi sang ô chữ khác"
                className="px-2.5 py-1 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-2xs"
              >
                <RotateCcw className="size-3 text-blue-500" />
                <span>Đổi ván</span>
              </button>
            )}
          </div>

          {/* Lives & Score */}
          <div className="flex items-center gap-4">
            {/* Lives */}
            <div className="flex items-center gap-1" title={`${lives} lượt thử cơ hội còn lại`}>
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

            {/* Timer */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
              <Clock className="size-3.5 text-blue-500" />
              <span>{formatTimer(elapsedSeconds)}</span>
            </div>

            {/* Score */}
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-medium block">Điểm</span>
              <span className="text-sm font-black text-blue-600 dark:text-blue-400 font-mono">
                {score}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Status Feedback Notification Banner (Right/Wrong alerts) */}
        {feedback && (
          <div
            className={`p-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3 shadow-md animate-in fade-in slide-in-from-top-1 duration-200 ${
              feedback.type === "success"
                ? "bg-emerald-500/15 border-2 border-emerald-500/40 text-emerald-800 dark:text-emerald-200 shadow-emerald-500/10"
                : feedback.type === "error"
                  ? "bg-rose-500/15 border-2 border-rose-500/40 text-rose-800 dark:text-rose-200 animate-shake shadow-rose-500/10"
                  : "bg-blue-500/15 border-2 border-blue-500/40 text-blue-800 dark:text-blue-200 shadow-blue-500/10"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 sm:size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {feedback.type === "error" && (
                <AlertCircle className="size-4 sm:size-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              {feedback.type === "info" && (
                <Sparkles className="size-4 sm:size-5 text-blue-600 dark:text-blue-400 shrink-0" />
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

        {/* Current Active Clue Ribbon */}
        {activeClue ? (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-teal-500/10 border border-blue-500/25 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2.5">
              {solvedClueKeys.has(`${activeClue.direction}-${activeClue.num}`) ? (
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center gap-1 shadow-xs">
                  <CheckCircle2 className="size-3" />
                  #{activeClue.num} {activeClue.direction === "ACROSS" ? "Ngang" : "Dọc"} (ĐÃ GIẢI)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white font-black text-xs">
                  #{activeClue.num} {activeClue.direction === "ACROSS" ? "Ngang" : "Dọc"}
                </span>
              )}
              <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                {activeClue.meaningVi}
              </p>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                ({activeClue.word.length} chữ cái)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveDirection((d) => (d === "ACROSS" ? "DOWN" : "ACROSS"))}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer shadow-2xs transition-all"
                title="Bấm Space để đổi hướng"
              >
                Đổi hướng ({activeDirection === "ACROSS" ? "Dọc ↵" : "Ngang ↵"})
              </button>
              <VocabAudioButton
                word={{
                  headword: activeClue.word,
                  audioUsUrl: "",
                  audioUkUrl: "",
                }}
                compact
              />
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-xs text-slate-400 font-medium text-center">
            Chạm vào bất kỳ ô chữ nào trên bảng để bắt đầu giải!
          </div>
        )}
      </div>

      {/* Main Play Body: Crossword Grid + Clues Columns */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Game Over Banner */}
        {isGameOver && (
          <div className="p-6 rounded-3xl bg-gradient-to-b from-rose-50 to-white dark:from-rose-950/30 dark:to-slate-900 border-2 border-rose-200 dark:border-rose-900/60 text-center space-y-3 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 flex items-center justify-center mx-auto shadow-md shadow-rose-500/20">
              <Skull className="size-7" />
            </div>
            <h3 className="text-xl font-black text-rose-600 dark:text-rose-400">
              Hết Trái Tim Cơ Hội!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Bạn đã dùng hết {MAX_LIVES} lượt kiểm tra sai. Hãy thử lại ô chữ này nhé!
            </p>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={initializeBoard}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-rose-500/20 transition-all hover:scale-105 active:scale-95"
              >
                Thử lại từ đầu
              </button>
            </div>
          </div>
        )}

        {/* Victory Banner */}
        {isCompleted && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-800/80 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <Trophy className="size-8 text-amber-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300">
                Hoàn Thành Toàn Bộ Ô Chữ! 🎉
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Bạn đã giải xong toàn bộ các từ đan xen trong {formatTimer(elapsedSeconds)}!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto py-1">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Thời gian</span>
                <strong className="text-base font-black text-blue-600 font-mono">
                  {formatTimer(elapsedSeconds)}
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-400 block font-medium">Điểm số</span>
                <strong className="text-base font-black text-emerald-600 font-mono">
                  {score}
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBoardIndex((prev) => prev + 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm cursor-pointer shadow-lg shadow-emerald-500/25 transition-all hover:scale-105 active:scale-95"
              >
                <span>Chơi ô chữ tiếp theo</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left / Center: The Crossword Matrix (8 cols, 100% full width, no scrollbar) */}
          <div className="lg:col-span-8 flex flex-col items-center justify-center space-y-4 w-full">
            {/* The Grid Box Container - Perfectly responsive, NO scrollbar */}
            <div className="w-full flex justify-center p-0.5 sm:p-2">
              <div
                className="w-full max-w-[540px] aspect-square grid gap-1 sm:gap-1.5 p-2 sm:p-3.5 rounded-3xl bg-slate-100/90 dark:bg-slate-800/80 border-2 border-slate-200/90 dark:border-slate-700/80 shadow-md select-none"
                style={{
                  gridTemplateColumns: `repeat(${currentBoard.size}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${currentBoard.size}, minmax(0, 1fr))`,
                }}
              >
                {solutionGrid.map((rowArr, r) =>
                  rowArr.map((solutionChar, c) => {
                    const isPlayable = Boolean(solutionChar);
                    const clueNum = cellClueNumbers.get(`${r}-${c}`);
                    const isSelected = selectedCell.r === r && selectedCell.c === c;

                    // Check if cell is in active word
                    let inActiveWord = false;
                    if (activeClue && isPlayable) {
                      for (let i = 0; i < activeClue.word.length; i++) {
                        const cr = activeClue.direction === "ACROSS" ? activeClue.r : activeClue.r + i;
                        const cc = activeClue.direction === "ACROSS" ? activeClue.c + i : activeClue.c;
                        if (cr === r && cc === c) {
                          inActiveWord = true;
                          break;
                        }
                      }
                    }

                    const userVal = userLetters[r]?.[c] || "";
                    const isWrong = wrongCells.has(`${r}-${c}`) || (autoCheck && isPlayable && Boolean(userVal) && userVal !== solutionChar);

                    // Check if cell is in a solved word
                    const cluesAtCell = cellToClues.get(`${r}-${c}`);
                    const isCellSolved = Boolean(
                      (cluesAtCell?.ACROSS && solvedClueKeys.has(`ACROSS-${cluesAtCell.ACROSS.num}`)) ||
                      (cluesAtCell?.DOWN && solvedClueKeys.has(`DOWN-${cluesAtCell.DOWN.num}`))
                    );

                    const isCorrect = isPlayable && Boolean(userVal) && userVal === solutionChar && (autoCheck || isCellSolved);

                    // Block cell (Non-black, soft neutral rounded block)
                    if (!isPlayable) {
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="w-full h-full aspect-square rounded-lg sm:rounded-xl bg-slate-200/70 dark:bg-slate-700/50 border border-slate-300/40 dark:border-slate-600/30 flex items-center justify-center opacity-60"
                        >
                          <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-slate-300 dark:bg-slate-500" />
                        </div>
                      );
                    }

                    // Playable letter cell with crystal clear feedback styling
                    let cellClasses = "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/90 text-slate-800 dark:text-slate-100 border-2 border-slate-300/80 dark:border-slate-600 hover:border-blue-400";

                    if (isWrong) {
                      // Wrong letter styling takes absolute priority so user always sees mistakes!
                      if (isSelected) {
                        cellClasses = "bg-rose-100 dark:bg-rose-950/85 text-rose-900 dark:text-rose-100 border-2 border-rose-500 ring-4 ring-rose-400/60 z-20 scale-105 shadow-md animate-shake";
                      } else {
                        cellClasses = "bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border-2 border-rose-500 animate-shake shadow-xs";
                      }
                    } else if (isSelected) {
                      // Selected cursor
                      cellClasses = "bg-amber-100 dark:bg-amber-400 text-amber-950 border-2 border-amber-500 ring-2 ring-amber-400/60 z-10 scale-105 shadow-md";
                    } else if (isCellSolved) {
                      // Solved word cells
                      cellClasses = "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-2 border-emerald-400/80 dark:border-emerald-500/70 shadow-2xs";
                    } else if (inActiveWord) {
                      // Currently active clue letters
                      cellClasses = "bg-sky-100 dark:bg-sky-950/70 text-sky-900 dark:text-sky-100 border-2 border-sky-400 dark:border-sky-500/70 shadow-xs";
                    } else if (isCorrect) {
                      cellClasses = "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-2 border-emerald-400";
                    }

                    return (
                      <div
                        key={`${r}-${c}`}
                        onClick={() => handleCellClick(r, c)}
                        className={`relative w-full h-full aspect-square rounded-lg sm:rounded-xl flex items-center justify-center font-black text-xs sm:text-base md:text-lg cursor-pointer transition-all duration-150 shadow-xs select-none ${cellClasses}`}
                      >
                        {/* Clue Number Badge */}
                        {clueNum && (
                          <span
                            className={`absolute top-0.5 left-1 text-[7px] sm:text-[9px] font-mono font-bold leading-none ${
                              isWrong
                                ? "text-rose-600 dark:text-rose-400"
                                : isSelected
                                  ? "text-amber-900"
                                  : inActiveWord
                                    ? "text-sky-700 dark:text-sky-300"
                                    : "text-slate-400 dark:text-slate-400"
                            }`}
                          >
                            {clueNum}
                          </span>
                        )}

                        <span className="font-mono">{userVal}</span>
                      </div>
                    );
                  }),
                )}
              </div>
            </div>

            {/* Hidden Input for Keyboard Typing */}
            <input
              ref={inputRef}
              type="text"
              className="sr-only"
              autoComplete="off"
              spellCheck="false"
            />

            {/* Grid Tool Bar: Reveal Cell, Reveal Word, Check Current Word, Check Errors, Auto-Check Toggle */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 w-full">
              <button
                type="button"
                onClick={handleCheckCurrentWord}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Kiểm tra từ đang chọn"
              >
                <CheckCircle2 className="size-3.5 text-blue-500" />
                <span>Kiểm tra từ này</span>
              </button>

              <button
                type="button"
                onClick={handleRevealCell}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Tiết lộ chữ cái ở ô này (-20đ)"
              >
                <Lightbulb className="size-3.5 text-amber-500" />
                <span>Mở ô này</span>
              </button>

              <button
                type="button"
                onClick={handleRevealWord}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Mở toàn bộ từ đang chọn (-50đ)"
              >
                <Wand2 className="size-3.5 text-indigo-500" />
                <span>Mở cả từ</span>
              </button>

              <button
                type="button"
                onClick={handleCheckErrors}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Kiểm tra các ô sai mà không tiết lộ đáp án (-10đ)"
              >
                <Eye className="size-3.5 text-rose-500" />
                <span>Kiểm tra lỗi toàn bảng</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoCheck((c) => !c)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  autoCheck
                    ? "bg-emerald-500 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                }`}
                title="Bật/tắt tự động báo lỗi khi gõ"
              >
                <Check className="size-3.5" />
                <span>Báo lỗi tức thì {autoCheck ? "Bật" : "Tắt"}</span>
              </button>
            </div>
          </div>

          {/* Right: Across & Down Clues Column List (4 cols, compact & elegant) */}
          <div className="lg:col-span-4 space-y-3 w-full">
            <div className="grid grid-cols-1 gap-3">
              {/* ACROSS Clues Panel */}
              <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-700/60">
                  <h4 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                    <ArrowRight className="size-3.5" />
                    Hàng Ngang ({acrossClues.length})
                  </h4>
                </div>

                <div className="space-y-1.5 max-h-44 sm:max-h-52 overflow-y-auto pr-1">
                  {acrossClues.map((clue) => {
                    const isSelectedClue =
                      activeClue?.num === clue.num && activeClue?.direction === "ACROSS";
                    const isSolved = solvedClueKeys.has(`ACROSS-${clue.num}`);

                    return (
                      <div
                        key={`across-${clue.num}`}
                        onClick={() => handleSelectClue(clue)}
                        className={`p-2 rounded-xl border text-left text-xs transition-all cursor-pointer select-none ${
                          isSelectedClue
                            ? "bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-950 dark:text-blue-100 shadow-2xs ring-1 ring-blue-400/50"
                            : isSolved
                              ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/60 text-emerald-950 dark:text-emerald-100 shadow-2xs"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-600"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span
                            className={`font-black text-[11px] flex items-center gap-1 ${
                              isSolved
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-blue-600 dark:text-blue-400"
                            }`}
                          >
                            {isSolved && <CheckCircle2 className="size-3 text-emerald-500 shrink-0" />}
                            #{clue.num} ({clue.word.length} chữ)
                          </span>
                          <span
                            className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded-md ${
                              isSolved
                                ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                                : "text-slate-400"
                            }`}
                          >
                            {isSolved ? "Đã giải" : clue.partOfSpeech}
                          </span>
                        </div>
                        <p
                          className={`font-semibold line-clamp-2 leading-tight text-[11px] sm:text-xs ${
                            isSolved ? "text-emerald-900 dark:text-emerald-200" : ""
                          }`}
                        >
                          {clue.meaningVi}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* DOWN Clues Panel */}
              <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-700/60">
                  <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <ArrowDown className="size-3.5" />
                    Hàng Dọc ({downClues.length})
                  </h4>
                </div>

                <div className="space-y-1.5 max-h-44 sm:max-h-52 overflow-y-auto pr-1">
                  {downClues.map((clue) => {
                    const isSelectedClue =
                      activeClue?.num === clue.num && activeClue?.direction === "DOWN";
                    const isSolved = solvedClueKeys.has(`DOWN-${clue.num}`);

                    return (
                      <div
                        key={`down-${clue.num}`}
                        onClick={() => handleSelectClue(clue)}
                        className={`p-2 rounded-xl border text-left text-xs transition-all cursor-pointer select-none ${
                          isSelectedClue
                            ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-950 dark:text-indigo-100 shadow-2xs ring-1 ring-indigo-400/50"
                            : isSolved
                              ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/60 text-emerald-950 dark:text-emerald-100 shadow-2xs"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-600"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span
                            className={`font-black text-[11px] flex items-center gap-1 ${
                              isSolved
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-indigo-600 dark:text-indigo-400"
                            }`}
                          >
                            {isSolved && <CheckCircle2 className="size-3 text-emerald-500 shrink-0" />}
                            #{clue.num} ({clue.word.length} chữ)
                          </span>
                          <span
                            className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded-md ${
                              isSolved
                                ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                                : "text-slate-400"
                            }`}
                          >
                            {isSolved ? "Đã giải" : clue.partOfSpeech}
                          </span>
                        </div>
                        <p
                          className={`font-semibold line-clamp-2 leading-tight text-[11px] sm:text-xs ${
                            isSolved ? "text-emerald-900 dark:text-emerald-200" : ""
                          }`}
                        >
                          {clue.meaningVi}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={initializeBoard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 cursor-pointer transition-all"
              >
                <RotateCcw className="size-3.5" />
                <span>Đặt lại lưới</span>
              </button>

              <button
                type="button"
                onClick={() => setBoardIndex((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 cursor-pointer transition-all"
              >
                <span>Đổi ô chữ khác</span>
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
