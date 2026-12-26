"use client";

import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import CrosswordClassicGame from "./CrosswordClassicGame";
import CrosswordVerticalGame from "./CrosswordVerticalGame";
import FillBlankGame from "./FillBlankGame";
import FlashcardSwipeGame from "./FlashcardSwipeGame";
import HangmanGame from "./HangmanGame";
import ListenChooseGame from "./ListenChooseGame";
import ListenTypeGame from "./ListenTypeGame";
import MatchingPairsGame from "./MatchingPairsGame";
import MemoryMatchGame from "./MemoryMatchGame";
import MissingLetterGame from "./MissingLetterGame";
import MultipleChoiceGame from "./MultipleChoiceGame";
import PronunciationChallengeGame from "./PronunciationChallengeGame";
import SentenceBuilderGame from "./SentenceBuilderGame";
import SpeedRoundGame from "./SpeedRoundGame";
import TrueFalseGame from "./TrueFalseGame";
import WordChainGame from "./WordChainGame";
import WordLadderGame from "./WordLadderGame";
import WordScrambleGame from "./WordScrambleGame";
import WordSearchGame from "./WordSearchGame";

interface GameRendererProps {
  gameId: string;
  deck: VocabDeck;
  words: VocabWord[];
  onFinish?: (stats: { score: number; accuracy: number; total: number }) => void;
  onAnswer?: (word: VocabWord, ok: boolean) => void;
  onRestart?: () => void;
}

export default function GameRenderer({
  gameId,
  deck,
  words,
  onFinish,
  onAnswer,
  onRestart,
}: GameRendererProps) {
  const commonProps = {
    deck,
    words,
    onFinish,
    onAnswer,
    onRestart,
  };

  switch (gameId) {
    // Nhóm 1: Đoán từ / chữ cái
    case "hangman":
      return <HangmanGame {...commonProps} />;
    case "word-scramble":
      return <WordScrambleGame {...commonProps} />;
    case "missing-letter":
      return <MissingLetterGame {...commonProps} />;
    case "word-search":
    case "hidden-word":
      return <WordSearchGame {...commonProps} />;

    // Nhóm 2: Ô chữ / câu đố dạng lưới
    case "crossword-vertical":
      return <CrosswordVerticalGame {...commonProps} />;
    case "crossword-classic":
    case "crossword":
      return <CrosswordClassicGame {...commonProps} />;
    case "word-ladder":
      return <WordLadderGame {...commonProps} />;

    // Nhóm 3: Thẻ bài / ghép cặp
    case "memory-match":
      return <MemoryMatchGame {...commonProps} />;
    case "matching-pairs":
    case "match":
      return <MatchingPairsGame {...commonProps} />;
    case "flashcard-swipe":
      return <FlashcardSwipeGame {...commonProps} />;

    // Nhóm 4: Trắc nghiệm / điền từ
    case "multiple-choice":
    case "quiz":
      return <MultipleChoiceGame {...commonProps} />;
    case "fill-blank":
      return <FillBlankGame {...commonProps} />;
    case "true-false":
      return <TrueFalseGame {...commonProps} />;

    // Nhóm 5: Nghe / phát âm
    case "listen-type":
      return <ListenTypeGame {...commonProps} />;
    case "listen-choose":
      return <ListenChooseGame {...commonProps} />;
    case "pronunciation":
      return <PronunciationChallengeGame {...commonProps} />;

    // Nhóm 6: Tốc độ
    case "speed-round":
      return <SpeedRoundGame {...commonProps} />;

    // Nhóm 7: Câu chuyện / ứng dụng thực tế
    case "sentence-builder":
      return <SentenceBuilderGame {...commonProps} />;
    case "word-chain":
      return <WordChainGame {...commonProps} />;

    default:
      return <MultipleChoiceGame {...commonProps} />;
  }
}
