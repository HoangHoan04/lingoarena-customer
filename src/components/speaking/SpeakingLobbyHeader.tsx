"use client";

import type { QuestionLookup } from "@/types/question";
import type { SpeakingLevel } from "@/types/speaking-room";
import {
  Flame,
  Globe2,
  Headphones,
  Loader2,
  Mic,
  PlusCircle,
  Radio,
  Sparkles,
  Sprout,
  Users,
  Zap,
} from "lucide-react";

interface SpeakingLobbyHeaderProps {
  selectedLevel: SpeakingLevel;
  selectedTopic: string;
  topics: QuestionLookup[];
  topicsLoading?: boolean;
  activeTab: "rooms" | "create";
  onSelectLevel: (level: SpeakingLevel) => void;
  onSelectTopic: (topicId: string) => void;
  onChangeTab: (tab: "rooms" | "create") => void;
  liveUsersCount?: number;
  activeRoomsCount?: number;
}

export function SpeakingLobbyHeader({
  selectedLevel,
  selectedTopic,
  topics,
  topicsLoading = false,
  activeTab,
  onSelectLevel,
  onSelectTopic,
  onChangeTab,
  liveUsersCount = 142,
  activeRoomsCount = 28,
}: SpeakingLobbyHeaderProps) {
  const levels: {
    key: SpeakingLevel;
    label: string;
    cefr: string;
    icon: React.ReactNode;
    color: string;
    activeClass: string;
  }[] = [
    {
      key: "ALL",
      label: "Tất cả",
      cefr: "All",
      icon: <Globe2 className="size-3.5" />,
      color: "text-slate-600 dark:text-slate-300",
      activeClass:
        "bg-blue-700 text-white border-blue-700 shadow-md shadow-blue-700/25",
    },
    {
      key: "A1-A2",
      label: "Sơ cấp",
      cefr: "A1 - A2",
      icon: <Sprout className="size-3.5 text-emerald-500" />,
      color: "text-emerald-600 dark:text-emerald-400",
      activeClass:
        "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25",
    },
    {
      key: "B1-B2",
      label: "Trung cấp",
      cefr: "B1 - B2",
      icon: <Zap className="size-3.5 text-sky-500" />,
      color: "text-sky-600 dark:text-sky-400",
      activeClass:
        "bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-600/25",
    },
    {
      key: "C1-C2",
      label: "Nâng cao",
      cefr: "C1 - C2",
      icon: <Flame className="size-3.5 text-rose-500" />,
      color: "text-rose-600 dark:text-rose-400",
      activeClass:
        "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/25",
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. HERO BANNER: BRAND DEEP BLUE (#1b2950 / #2b417e), SLEEK & MODERN */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-950 via-[#162244] to-slate-950 text-white border border-blue-900/40 p-5 sm:p-7 shadow-xl">
        {/* Glow backdrop decorative rings */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-wider text-blue-200">
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
              </span>
              <span>Voice Rooms 24/7 · Luyện Nói Cùng Người Thật</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              Phòng Luyện Nói Tiếng Anh{" "}
              <span className="bg-linear-to-r from-blue-300 via-sky-200 to-indigo-100 bg-clip-text text-transparent">
                Trực Tiếp
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed line-clamp-2">
              Tham gia các phòng đàm thoại giọng nói thật với bạn bè và người học trên toàn hệ thống. Thảo luận tự nhiên theo chủ đề, tự tin phản xạ.
            </p>

            {/* Quick Live Stats */}
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-medium">
                <Users className="size-3.5 text-emerald-400" />
                <strong className="text-white font-bold">{liveUsersCount}</strong> đang trực tuyến
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Headphones className="size-3.5 text-blue-400" />
                <strong className="text-white font-bold">{activeRoomsCount}</strong> phòng đang mở
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 font-medium text-amber-300">
                <Sparkles className="size-3.5" /> Miễn phí 100%
              </span>
            </div>
          </div>

          {/* Action CTA in Hero */}
          <div className="shrink-0 flex sm:flex-col items-stretch justify-center gap-2">
            <button
              type="button"
              onClick={() => onChangeTab("create")}
              className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer ${
                activeTab === "create"
                  ? "bg-white text-slate-900 shadow-white/10"
                  : "bg-linear-to-r from-blue-700 to-indigo-800 hover:from-blue-600 hover:to-indigo-700 text-white shadow-blue-900/40 hover:scale-102 active:scale-98"
              }`}
            >
              <PlusCircle className="size-4" />
              <span>Tạo Phòng Nói Mới</span>
            </button>

            {activeTab === "create" && (
              <button
                type="button"
                onClick={() => onChangeTab("rooms")}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors text-center cursor-pointer"
              >
                ← Quay lại danh sách
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. UNIFIED SMART TOOLBAR (COMPACT & INTUITIVE) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 sm:p-4 shadow-sm space-y-3">
        {/* ROW 1: COMPACT TABS + LEVEL FILTER CHIPS */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* A. COMPACT SEGMENTED PILL TAB SWITCH */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 self-start">
            <button
              type="button"
              onClick={() => onChangeTab("rooms")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === "rooms"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Users className="size-3.5" />
              <span>Phòng Đang Mở</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                {activeRoomsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("create")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "create"
                  ? "bg-blue-700 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <PlusCircle className="size-3.5" />
              <span>Tạo Phòng Riêng</span>
            </button>
          </div>

          {/* B. COMPACT CEFR LEVEL SELECTOR CHIPS */}
          {activeTab === "rooms" && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 mr-1 hidden sm:inline">
                Trình độ:
              </span>
              {levels.map((lvl) => {
                const isSelected = selectedLevel === lvl.key;
                return (
                  <button
                    key={lvl.key}
                    type="button"
                    onClick={() => onSelectLevel(lvl.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      isSelected
                        ? lvl.activeClass
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{lvl.icon}</span>
                    <span>{lvl.label}</span>
                    <span
                      className={`text-[10px] opacity-80 font-mono ${
                        isSelected ? "text-white" : "text-slate-400"
                      }`}
                    >
                      ({lvl.cefr})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ROW 2: TOPICS HORIZONTAL CHIP SCROLLER (ONLY IN ROOMS TAB) */}
        {activeTab === "rooms" && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 shrink-0 hidden sm:inline">
              Chủ đề:
            </span>

            {topicsLoading ? (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang tải chủ đề...</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 w-full">
                <button
                  type="button"
                  onClick={() => onSelectTopic("ALL")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                    selectedTopic === "ALL"
                      ? "bg-blue-700 text-white border-blue-700 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Tất cả chủ đề
                </button>

                {topics.map((t) => {
                  const id = t.id || t.value || "";
                  const isSelected = selectedTopic === id;
                  return (
                    <button
                      key={id || t.name}
                      type="button"
                      onClick={() => onSelectTopic(isSelected ? "ALL" : id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer border ${
                        isSelected
                          ? "bg-blue-700 text-white border-blue-700 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300"
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
