"use client";

import VocabAudioButton from "@/components/vocabulary/VocabAudioButton";
import { playErrorSound, playResultFeedback, playSuccessSound, pronounceWord } from "@/lib/sound";
import { formatIpa } from "@/lib/vocab";
import type { VocabWord } from "@/types/vocabulary";
import { CheckCircle2, Heart, Mic, MicOff, RotateCcw, Skull, Sparkles, Star, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { GameProps } from "../games.config";

const MAX_LIVES = 3;

export default function PronunciationChallengeGame({ words, onFinish, onAnswer }: GameProps) {
  const eligibleWords = useMemo(
    () => words.filter((w) => w.headword && /^[a-zA-Z\s-]+$/.test(w.headword)),
    [words],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [stars, setStars] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [hasSupport, setHasSupport] = useState(true);
  const [lives, setLives] = useState(MAX_LIVES);
  const [isGameOver, setIsGameOver] = useState(false);

  const currentWord = eligibleWords[currentIndex];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setHasSupport(false);
      }
    }
  }, []);

  useEffect(() => {
    setTranscript("");
    setStars(null);
    setIsRecording(false);
  }, [currentIndex]);

  const startListening = () => {
    if (typeof window === "undefined" || isGameOver) return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setHasSupport(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsRecording(true);
        setTranscript("");
        setStars(null);
      };

      recognition.onresult = (event: any) => {
        const text = event.results?.[0]?.[0]?.transcript || "";
        setTranscript(text);
        evaluatePronunciation(text);
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch {
      setIsRecording(false);
    }
  };

  const evaluatePronunciation = (userSpoken: string) => {
    if (!currentWord || isGameOver) return;
    const target = currentWord.headword.toLowerCase().trim();
    const spoken = userSpoken.toLowerCase().trim();

    let earnedStars = 1;
    if (spoken === target) {
      earnedStars = 3;
    } else if (spoken.includes(target) || target.includes(spoken)) {
      earnedStars = 2;
    }

    setStars(earnedStars);

    if (earnedStars >= 2) {
      playSuccessSound();
      onAnswer?.(currentWord, true);
      setScore((s) => s + earnedStars * 50);
    } else {
      playErrorSound();
      onAnswer?.(currentWord, false);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        setIsGameOver(true);
        if (onFinish) {
          onFinish({
            score,
            accuracy: 60,
            total: eligibleWords.length,
          });
        }
      }
    }
  };

  const handleManualPass = (earnedStars: number) => {
    if (isGameOver) return;
    setStars(earnedStars);
    if (earnedStars >= 2) {
      playSuccessSound();
      onAnswer?.(currentWord, true);
      setScore((s) => s + earnedStars * 50);
    } else {
      playErrorSound();
      onAnswer?.(currentWord, false);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        setIsGameOver(true);
        if (onFinish) {
          onFinish({
            score,
            accuracy: 60,
            total: eligibleWords.length,
          });
        }
      }
    }
  };

  const handleNextWord = () => {
    if (currentIndex + 1 < eligibleWords.length) {
      setCurrentIndex((i) => i + 1);
    } else if (onFinish) {
      onFinish({
        score,
        accuracy: 100,
        total: eligibleWords.length,
      });
    }
  };

  if (!eligibleWords.length || !currentWord) {
    return (
      <div className="rounded-3xl border border-dashed p-10 text-center text-slate-500">
        Bộ từ vựng này không có đủ từ thích hợp để chơi Pronunciation Challenge.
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
          Bạn đã phát âm chưa chuẩn {MAX_LIVES} lần. Hãy nghe lại phát âm mẫu và luyện tập lại nhé!
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setLives(MAX_LIVES);
              setIsGameOver(false);
              setCurrentIndex(0);
              setScore(0);
              setTranscript("");
              setStars(null);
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
        <span className="text-xs font-bold text-rose-500 dark:text-rose-300">
          Từ {currentIndex + 1} / {eligibleWords.length}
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

      {/* Word Model Audio & IPA */}
      <div className="text-center py-6 px-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-center gap-2">
          <VocabAudioButton word={currentWord} compact />
        </div>

        <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          {currentWord.headword}
        </h2>

        {ipa && <p className="text-sm font-semibold text-slate-400">{ipa}</p>}

        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
          {currentWord.meaningVi}
        </p>
      </div>

      {/* Mic Recording Area */}
      <div className="text-center space-y-4 py-2">
        {hasSupport ? (
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={startListening}
              disabled={isRecording}
              className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                isRecording
                  ? "bg-rose-500 text-white ring-8 ring-rose-500/30 scale-110 animate-pulse"
                  : "bg-rose-500 text-white hover:scale-105 active:scale-95"
              }`}
            >
              <Mic className="size-10" />
            </button>
            <p className="text-xs font-bold text-slate-500">
              {isRecording ? "Đang lắng nghe giọng bạn..." : "Chạm vào micro và đọc to từ vựng"}
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-2">
            <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
              Trình duyệt chưa bật quyền Micro hoặc không hỗ trợ Web Speech API. Bạn có thể tự nghe và tự chấm điểm:
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleManualPass(1)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                1 sao
              </button>
              <button
                type="button"
                onClick={() => handleManualPass(2)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                2 sao
              </button>
              <button
                type="button"
                onClick={() => handleManualPass(3)}
                className="px-3 py-1.5 rounded-xl bg-primary text-on-brand text-xs font-bold"
              >
                3 sao
              </button>
            </div>
          </div>
        )}

        {/* Spoken result & Stars */}
        {transcript && (
          <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 max-w-sm mx-auto">
            <p className="text-xs text-slate-400">Âm thanh AI nhận diện được:</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              &ldquo;{transcript}&rdquo;
            </p>
          </div>
        )}

        {stars !== null && (
          <div className="space-y-2 animate-in zoom-in-95 duration-200">
            <div className="flex justify-center gap-1.5">
              {[1, 2, 3].map((starIdx) => (
                <Star
                  key={starIdx}
                  className={`size-7 ${
                    starIdx <= stars
                      ? "text-amber-400 fill-amber-400 scale-110"
                      : "text-slate-200 dark:text-slate-700"
                  } transition-all`}
                />
              ))}
            </div>

            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {stars === 3
                ? "Phát âm xuất sắc chuẩn xác!"
                : stars === 2
                  ? "Phát âm tương đối tốt!"
                  : "Cần chú ý khẩu hình và bật âm cuối!"}
            </p>

            <button
              type="button"
              onClick={handleNextWord}
              className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-on-brand text-xs font-bold cursor-pointer mt-2"
            >
              {currentIndex + 1 < eligibleWords.length ? "Từ tiếp theo →" : "Xem kết quả"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
