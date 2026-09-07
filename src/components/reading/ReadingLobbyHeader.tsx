"use client";

import { TopicFilterBar } from "@/components/common/TopicFilterBar";
import type { QuestionLookup } from "@/types/question";
import type { ReadingExamType } from "@/types/reading";
import {
  BookOpen,
  Compass,
  Gauge,
  Search,
  Sparkles,
  X,
} from "lucide-react";

interface ReadingLobbyHeaderProps {
  selectedExam: ReadingExamType;
  selectedLevel: string;
  selectedTopicId: string;
  topics: QuestionLookup[];
  topicsLoading?: boolean;
  activeMode: "catalog" | "speed";
  searchQuery: string;
  onSelectExam: (exam: ReadingExamType) => void;
  onSelectLevel: (level: string) => void;
  onSelectTopic: (topicId: string) => void;
  onChangeMode: (mode: "catalog" | "speed") => void;
  onSearchChange: (query: string) => void;
  passagesCount: number;
  examTypes?: QuestionLookup[];
}

const CEFR_LEVELS = ["ALL", "A2", "B1", "B2", "C1", "C2"];

export function ReadingLobbyHeader({
  selectedExam,
  selectedLevel,
  selectedTopicId,
  topics,
  topicsLoading = false,
  activeMode,
  searchQuery,
  onSelectExam,
  onSelectLevel,
  onSelectTopic,
  onChangeMode,
  onSearchChange,
  passagesCount,
  examTypes = [],
}: ReadingLobbyHeaderProps) {
  return (
    <div className="space-y-4">
      {/* 1. HERO BANNER: LingoArena Navy Blue Brand, Sleek & Modern */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-950 via-[#162244] to-slate-950 text-white p-5 sm:p-7 border border-blue-900/40 shadow-xl space-y-4">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-wider text-blue-200">
            <Sparkles className="size-3.5 text-amber-400" />
            <span>Phòng Luyện Đọc Hiểu Tiếng Anh Chuyên Sâu</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            Luyện Đọc Hiểu{" "}
            <span className="bg-linear-to-r from-blue-300 via-sky-200 to-indigo-100 bg-clip-text text-transparent">
              Reading Studio
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Nâng cao kỹ năng Skimming, Scanning và phân tích ngữ cảnh qua kho bài đọc chuẩn quốc tế.
            Hỗ trợ hiển thị dịch song ngữ từng đoạn, tra cứu từ vựng trực tiếp và đo tốc độ đọc chuẩn WPM.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-5 text-xs text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <BookOpen className="size-3.5 text-blue-400" />
              Đầy đủ các dạng bài thi chuẩn quốc tế
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <Compass className="size-3.5 text-sky-400" />
              Dịch song ngữ & Tra từ vựng trực tiếp
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <Gauge className="size-3.5 text-amber-400" />
              Đo tốc độ đọc (Words Per Minute)
            </span>
          </div>
        </div>
      </div>

      {/* 2. COMPACT & SLEEK UNIFIED TOOLBAR */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 sm:p-4 shadow-2xs space-y-3">
        {/* ROW 1: COMPACT SEGMENTED PILL TAB SWITCH */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onChangeMode("catalog")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeMode === "catalog"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/60 dark:border-slate-700/60 font-black"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <BookOpen className="size-3.5 text-blue-500" />
              <span>Thư viện bài đọc</span>
              {passagesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                  {passagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeMode("speed")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeMode === "speed"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/60 dark:border-slate-700/60 font-black"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Gauge className="size-3.5 text-amber-500" />
              <span>Luyện đọc tốc độ (WPM)</span>
            </button>
          </div>

          {activeMode === "catalog" && (
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <span>Đang hiển thị:</span>
              <strong className="text-slate-900 dark:text-white font-bold">{passagesCount} bài đọc</strong>
            </div>
          )}
        </div>

        {/* ROW 2: SEARCH & CEFR LEVEL FILTER CHIPS (ONLY IN CATALOG MODE) */}
        {activeMode === "catalog" && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-md flex items-center">
              <Search className="absolute left-3.5 size-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm bài đọc theo chủ đề, từ khóa..."
                className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-3 p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">
                CEFR:
              </span>
              {CEFR_LEVELS.map((lvl) => {
                const isSelected = selectedLevel === lvl;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSelectLevel(lvl)}
                    className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                      isSelected
                        ? "bg-[#162244] text-white border-blue-800 shadow-2xs font-bold"
                        : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:bg-white"
                    }`}
                  >
                    {lvl === "ALL" ? "Tất cả" : lvl}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ROW 3: COMPACT EXAM FILTER CHIPS (ONLY IN CATALOG MODE & WHEN EXAM TYPES EXIST) */}
        {activeMode === "catalog" && examTypes.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Kỳ thi:
            </span>

            <button
              type="button"
              onClick={() => onSelectExam("ALL")}
              className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                selectedExam === "ALL"
                  ? "bg-[#162244] text-white border-blue-800 shadow-2xs"
                  : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:bg-white"
              }`}
            >
              Tất cả
            </button>

            {examTypes.map((ex) => {
              const code = ex.code || ex.name;
              const isSelected = selectedExam === code;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onSelectExam(code)}
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#162244] text-white border-blue-800 shadow-2xs"
                      : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:bg-white"
                  }`}
                >
                  {ex.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. TOPIC FILTER ACCORDION (WHEN IN CATALOG MODE) */}
      {activeMode === "catalog" && (
        <TopicFilterBar
          topics={topics}
          selectedId={selectedTopicId}
          onSelect={onSelectTopic}
          accent="primary"
          loading={topicsLoading}
          title="Chọn chủ đề đọc"
          hint="Bài đọc được gắn chủ đề (Du lịch, Công việc, Môi trường…). Chọn chủ đề để luyện đúng ngữ cảnh."
        />
      )}
    </div>
  );
}
