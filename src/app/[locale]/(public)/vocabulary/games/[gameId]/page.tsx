"use client";

import { Link, useRouter } from "@/i18n/routing";
import {
  DeckSelectorModal,
  GameContainer,
  GameRenderer,
  getGameById,
  type GameDefinition,
} from "@/components/vocabulary/games";
import { pickLocaleText } from "@/lib/locale-text";
import { cefrBadgeClass, deckCefrLevel } from "@/lib/vocab";
import { vocabularyService } from "@/services/vocabulary.service";
import { useToastStore } from "@/stores/useToastStore";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import {
  ArrowLeft,
  BookOpen,
  Dice5,
  Gamepad2,
  HelpCircle,
  Layers3,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function GameDetailPage() {
  const locale = useLocale();
  const router = useRouter();
  const params = useParams<{ gameId: string }>();
  const searchParams = useSearchParams();
  const gameId = params.gameId;
  const deckSlug = searchParams.get("deck");
  const { addToast } = useToastStore();

  const game = getGameById(gameId);

  const [deck, setDeck] = useState<VocabDeck | null>(null);
  const [loadingDeck, setLoadingDeck] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [finishedStats, setFinishedStats] = useState<{
    score: number;
    accuracy: number;
    totalWords: number;
  } | null>(null);
  const [gameKey, setGameKey] = useState(0);

  // Fetch deck when deckSlug is present
  useEffect(() => {
    if (!deckSlug) {
      setDeck(null);
      return;
    }

    setLoadingDeck(true);
    vocabularyService
      .getDeckBySlug(deckSlug)
      .then((res) => {
        setDeck(res);
        setFinishedStats(null);
        setScore(0);
        setStreak(0);
        setTimerSeconds(0);
        setGameKey((k) => k + 1);
      })
      .catch((err) => {
        addToast(err?.message || "Không tìm thấy bộ từ vựng yêu cầu", "error");
        setDeck(null);
      })
      .finally(() => setLoadingDeck(false));
  }, [deckSlug, addToast]);

  // Timer loop when playing a deck
  useEffect(() => {
    if (!deck || finishedStats) return;

    const interval = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [deck, finishedStats]);

  const handleRestart = () => {
    setFinishedStats(null);
    setScore(0);
    setStreak(0);
    setTimerSeconds(0);
    setGameKey((k) => k + 1);
  };

  const handleFinish = useCallback(
    (stats: { score: number; accuracy: number; total: number }) => {
      setScore(stats.score);
      setFinishedStats({
        score: stats.score,
        accuracy: stats.accuracy,
        totalWords: stats.total,
      });
    },
    [],
  );

  const handleSelectNewDeck = (newDeck: VocabDeck) => {
    router.push(`/vocabulary/games/${gameId}?deck=${newDeck.slug}`);
  };

  if (!game) {
    return (
      <div className="py-20 text-center space-y-4 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
        <Gamepad2 className="size-12 mx-auto text-slate-400" />
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Không tìm thấy trò chơi
        </h2>
        <p className="text-sm text-slate-500">
          Trò chơi yêu cầu không tồn tại trong danh mục 20 mini-games.
        </p>
        <Link
          href="/vocabulary/games"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md"
        >
          <ArrowLeft className="size-4" /> Quay lại danh mục trò chơi
        </Link>
      </div>
    );
  }

  const Icon = game.icon;

  // VIEW 1: No deck selected yet -> Show Game Lobby & Deck Selector
  if (!deckSlug || (!loadingDeck && !deck)) {
    return (
      <div className="w-full space-y-8 pb-16">
        {/* Back Link */}
        <div>
          <Link
            href="/vocabulary/games"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-500 hover:text-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Quay lại danh mục trò chơi</span>
          </Link>
        </div>

        {/* Game Intro Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-900 via-indigo-950 to-purple-950 text-white p-6 sm:p-10 shadow-2xl border border-indigo-800/40">
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${game.badgeColor}`}
                >
                  {game.categoryNameVi}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  Độ khó: <strong className="text-amber-400">{game.difficulty}</strong>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`w-14 h-14 rounded-2xl bg-linear-to-br ${game.gradient} text-white flex items-center justify-center shadow-lg shrink-0`}
                >
                  <Icon className="size-8" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                    {game.nameVi}
                  </h1>
                  <span className="text-xs sm:text-sm font-bold text-purple-200">
                    {game.name}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-purple-100/90 leading-relaxed">
                {game.description}
              </p>

              {/* Instructions Pill */}
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-xs text-purple-100 space-y-1">
                <div className="flex items-center gap-1.5 font-black text-amber-300">
                  <Lightbulb className="size-4" />
                  <span>Hướng dẫn luật chơi:</span>
                </div>
                <p className="leading-relaxed">{game.instructions}</p>
              </div>
            </div>

            {/* Quick Skills list */}
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2 shrink-0 md:min-w-[200px]">
              <span className="text-[11px] font-black uppercase text-purple-300">
                Rèn luyện kỹ năng:
              </span>
              <div className="flex flex-wrap md:flex-col gap-1.5">
                {game.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-xl bg-white/10 text-white text-xs font-semibold"
                  >
                    ✓ {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section: Select Deck to Start */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="size-5 text-primary" />
                <span>Bước 2: Chọn Bộ Thẻ Để Bắt Đầu Trò Chơi</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Lựa chọn bộ từ vựng bạn muốn áp dụng vào trò chơi &ldquo;{game.nameVi}&rdquo;.
              </p>
            </div>
          </div>

          {/* Inline Deck Selector */}
          <div className="p-5 sm:p-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <DeckSelectorModal
              gameId={game.id}
              isModal={false}
              onSelectDeck={(pickedDeck) => {
                handleSelectNewDeck(pickedDeck);
              }}
            />
          </div>
        </section>
      </div>
    );
  }

  // VIEW 2: Deck selected -> Loading or Playing Arena
  if (loadingDeck) {
    return (
      <div className="w-full py-24 text-center space-y-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
          Đang nạp từ vựng cho trò chơi {game.nameVi}...
        </h3>
        <p className="text-xs text-slate-500">
          Chuẩn bị các câu đố từ bộ thẻ của bạn.
        </p>
      </div>
    );
  }

  if (!deck) return null;

  const words = deck.words || [];

  return (
    <div className="w-full space-y-6 pb-16">
      <GameContainer
        game={game}
        deck={deck}
        score={score}
        streak={streak}
        timerSeconds={timerSeconds}
        finishedStats={
          finishedStats
            ? {
                score: finishedStats.score,
                accuracy: finishedStats.accuracy,
                totalWords: finishedStats.totalWords,
                timeSpentSeconds: timerSeconds,
              }
            : null
        }
        onRestart={handleRestart}
        onSelectNewDeck={handleSelectNewDeck}
      >
        <GameRenderer
          key={gameKey}
          gameId={game.id}
          deck={deck}
          words={words}
          onFinish={handleFinish}
          onRestart={handleRestart}
        />
      </GameContainer>
    </div>
  );
}
