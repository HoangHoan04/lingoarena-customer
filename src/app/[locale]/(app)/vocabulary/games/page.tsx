"use client";

import { Link } from "@/i18n/routing";
import {
  GAME_CATEGORIES,
  VOCAB_GAMES,
  type GameCategory,
  type GameDefinition,
} from "@/components/vocabulary/games";
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Gamepad2,
  Play,
  Search,
  Sparkles,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

export default function VocabularyGamesPage() {
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredGames = useMemo(() => {
    return VOCAB_GAMES.filter((game) => {
      const matchCategory =
        selectedCategory === "all" || game.category === selectedCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        game.name.toLowerCase().includes(q) ||
        game.nameVi.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.skills.some((s) => s.toLowerCase().includes(q));

      return matchCategory && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  const activeCategoryInfo = useMemo(() => {
    return GAME_CATEGORIES.find((c) => c.id === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-8 pb-16">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-purple-900 via-indigo-900 to-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-purple-800/40">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-black uppercase tracking-wider text-purple-200 border border-white/10">
            <Gamepad2 className="size-4 text-amber-300" />
            <span>Đấu Trường Mini-Games Từ Vựng</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Kho Trò Chơi Học Từ Vựng LingoArena
          </h1>

          <p className="text-sm sm:text-base text-purple-100/90 leading-relaxed">
            Khám phá các trò chơi phản xạ, ô chữ, câu đố, nghe nói và tăng tốc độ tư duy.
            Chọn bất kỳ trò chơi nào bạn yêu thích, sau đó ghép với bộ từ vựng mục tiêu để bắt đầu thử thách!
          </p>

          {/* Quick Metrics Badges */}
          <div className="flex flex-wrap gap-3 pt-2 text-xs font-bold text-purple-200">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Sparkles className="size-3.5 text-amber-300" />
              <strong>{VOCAB_GAMES.length} Trò chơi</strong> đa dạng
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Trophy className="size-3.5 text-emerald-400" />
              <strong>7 Nhóm</strong> kỹ năng chuyên sâu
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Zap className="size-3.5 text-cyan-300" />
              Áp dụng cho mọi bộ thẻ
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm trò chơi (Hangman, Ô chữ, Nghe gõ, Đua tốc độ...)..."
              className="w-full h-11 pl-10 pr-9 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-colors shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="text-xs font-bold text-slate-500">
            Hiển thị <strong>{filteredGames.length}</strong> / {VOCAB_GAMES.length} trò chơi
          </div>
        </div>

        {/* Categories Tab Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {GAME_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 select-none ${
                  active
                    ? "bg-primary text-white shadow-md shadow-primary/25 scale-102"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {activeCategoryInfo && (
          <p className="text-xs text-slate-500 italic">
            💡 {activeCategoryInfo.description}
          </p>
        )}
      </div>

      {/* 20 Games Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGames.map((game, index) => {
          const Icon = game.icon;

          return (
            <div
              key={game.id}
              className="group relative flex flex-col justify-between rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xs hover:shadow-xl hover:border-primary/50 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="space-y-4">
                {/* Card Header: Icon, Category & Difficulty Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-13 h-13 rounded-2xl bg-linear-to-br ${game.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="size-7" />
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${game.badgeColor}`}
                    >
                      {game.categoryNameVi}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      Độ khó: <strong className="text-slate-600 dark:text-slate-300">{game.difficulty}</strong>
                    </span>
                  </div>
                </div>

                {/* Game Title & Description */}
                <div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                      {game.nameVi}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {game.name}
                  </span>

                  <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed line-clamp-2">
                    {game.description}
                  </p>
                </div>

                {/* Skills tags */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {game.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium"
                    >
                      #{skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Button: Chơi ngay -> Vào game rồi mới chọn bộ thẻ */}
              <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <BookOpen className="size-3.5" /> Chọn bộ từ sau
                </span>

                <Link
                  href={`/vocabulary/games/${game.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary/90 text-white text-xs font-black shadow-md shadow-primary/20 hover:scale-102 transition-all cursor-pointer"
                >
                  <Play className="size-3.5 fill-current" />
                  <span>Chơi ngay</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {filteredGames.length === 0 && (
        <div className="py-16 text-center rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
          <Gamepad2 className="size-12 mx-auto text-slate-400" />
          <p className="text-base font-bold text-slate-600 dark:text-slate-300">
            Không tìm thấy trò chơi nào khớp với &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            Xem lại tất cả trò chơi
          </button>
        </div>
      )}
    </div>
  );
}
