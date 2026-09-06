"use client";

import { Link, useRouter } from "@/i18n/routing";
import { pickLocaleText } from "@/lib/locale-text";
import { cefrBadgeClass, deckCefrLevel } from "@/lib/vocab";
import type { VocabDeck } from "@/types/vocabulary";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Layers3,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer as TimerIcon,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import DeckSelectorModal from "./DeckSelectorModal";
import type { GameDefinition } from "./games.config";

export interface GameSummaryStats {
  score: number;
  accuracy: number;
  totalWords: number;
  correctWords?: number;
  timeSpentSeconds?: number;
}

interface GameContainerProps {
  game: GameDefinition;
  deck: VocabDeck;
  score: number;
  streak?: number;
  timerSeconds?: number;
  finishedStats?: GameSummaryStats | null;
  onRestart?: () => void;
  onSelectNewDeck?: (newDeck: VocabDeck) => void;
  children: ReactNode;
}

export default function GameContainer({
  game,
  deck,
  score,
  streak = 0,
  timerSeconds,
  finishedStats,
  onRestart,
  onSelectNewDeck,
  children,
}: GameContainerProps) {
  const locale = useLocale();
  const router = useRouter();
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const cefr = deckCefrLevel(deck);
  const deckTitle = pickLocaleText(locale, deck.title, deck.titleEn);
  const Icon = game.icon;

  const formatTime = (sec?: number) => {
    if (sec === undefined) return "";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Game HUD Bar */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back & Game Info */}
          <div className="flex items-center gap-3">
            <Link
              href="/vocabulary/games"
              className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              title="Quay lại danh mục trò chơi"
            >
              <ArrowLeft className="size-5" />
            </Link>

            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl bg-linear-to-br ${game.gradient} text-white flex items-center justify-center shadow-md`}
              >
                <Icon className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                    {game.nameVi}
                  </h1>
                  <span
                    className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-black border uppercase ${game.badgeColor}`}
                  >
                    {game.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 line-clamp-1">
                    Bộ: {deckTitle}
                  </span>
                  <span>•</span>
                  <span className="font-bold text-primary dark:text-[#7b9bee]">
                    {cefr}
                  </span>
                  <span>•</span>
                  <span>{deck.itemCount || deck.words?.length || 0} từ</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Score, Streak, Timer, Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {timerSeconds !== undefined && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-xs font-bold shadow-2xs">
                <TimerIcon className="size-3.5 text-slate-400" />
                <span>{formatTime(timerSeconds)}</span>
              </div>
            )}

            {streak > 1 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-black shadow-2xs animate-pulse">
                <Flame className="size-3.5 fill-current" />
                <span>x{streak} chuỗi!</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-primary text-white text-xs font-black shadow-md shadow-primary/20">
              <Zap className="size-3.5 fill-current" />
              <span>{score} điểm</span>
            </div>

            {onRestart && (
              <button
                type="button"
                onClick={onRestart}
                className="w-9 h-9 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                title="Chơi lại từ đầu"
              >
                <RotateCcw className="size-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDeckModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              title="Đổi bộ từ vựng"
            >
              <Layers3 className="size-3.5 text-slate-500" />
              <span className="hidden sm:inline">Đổi bộ thẻ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Game Screen Canvas */}
      <div className="relative w-full">{children}</div>

      {/* Finished Summary Modal */}
      {finishedStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl text-center space-y-6">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-linear-to-tr from-amber-400 to-yellow-300 text-white flex items-center justify-center shadow-xl shadow-amber-500/25 animate-bounce">
              <Trophy className="size-10 text-amber-950 fill-current" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black uppercase tracking-wider">
                Thử thách hoàn thành!
              </span>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                {game.nameVi}
              </h3>
              <p className="text-xs text-slate-500">
                Bộ từ: <strong className="text-slate-700 dark:text-slate-200">{deckTitle}</strong>
              </p>
            </div>

            {/* Score & Stats Grid */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Điểm số
                </span>
                <p className="text-lg font-black text-primary dark:text-[#7b9bee]">
                  {finishedStats.score}
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Chính xác
                </span>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  {Math.round(finishedStats.accuracy)}%
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Từ đã luyện
                </span>
                <p className="text-lg font-black text-slate-700 dark:text-slate-200">
                  {finishedStats.correctWords ?? finishedStats.totalWords}/
                  {finishedStats.totalWords}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="space-y-2 pt-2">
              {onRestart && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-white text-sm font-black shadow-lg shadow-primary/25 cursor-pointer transition-all hover:scale-101"
                >
                  <RotateCcw className="size-4" /> Chơi lại lượt mới
                </button>
              )}

              <button
                type="button"
                onClick={() => setDeckModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition-all"
              >
                <Layers3 className="size-4 text-emerald-500" /> Chọn bộ từ vựng khác
              </button>

              <Link
                href="/vocabulary/games"
                className="block w-full py-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                ← Quay lại danh mục trò chơi
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Deck Selector Modal */}
      <DeckSelectorModal
        gameId={game.id}
        currentSlug={deck.slug}
        isModal
        isOpen={deckModalOpen}
        onClose={() => setDeckModalOpen(false)}
        onSelectDeck={(newDeck) => {
          setDeckModalOpen(false);
          if (onSelectNewDeck) {
            onSelectNewDeck(newDeck);
          } else {
            router.push(`/vocabulary/games/${game.id}?deck=${newDeck.slug}`);
          }
        }}
      />
    </div>
  );
}
