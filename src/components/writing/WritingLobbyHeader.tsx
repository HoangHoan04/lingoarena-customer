"use client";

import type { QuestionLookup } from "@/types/question";
import type { WritingExamType } from "@/types/writing";
import {
  BookOpen,
  FileCheck2,
  FileEdit,
  PenTool,
  Repeat,
  Sparkles,
} from "lucide-react";

interface WritingLobbyHeaderProps {
  selectedExam: WritingExamType;
  activeMode: "catalog" | "custom" | "paraphrase";
  onSelectExam: (exam: WritingExamType) => void;
  onChangeMode: (mode: "catalog" | "custom" | "paraphrase") => void;
  topicsCount: number;
  examTypes?: QuestionLookup[];
}

export function WritingLobbyHeader({
  selectedExam,
  activeMode,
  onSelectExam,
  onChangeMode,
  topicsCount,
  examTypes = [],
}: WritingLobbyHeaderProps) {
  return (
    <div className="space-y-4">
      {/* 1. HERO BANNER: LingoArena Navy Blue Brand, Sleek & Modern */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-950 via-[#162244] to-slate-950 text-white p-5 sm:p-7 border border-blue-900/40 shadow-xl space-y-4">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-wider text-blue-200">
            <Sparkles className="size-3.5 text-amber-400" />
            <span>Phòng Luyện Viết & Soạn Thảo Chuyên Nghiệp</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            Luyện Viết Tiếng Anh{" "}
            <span className="bg-linear-to-r from-blue-300 via-sky-200 to-indigo-100 bg-clip-text text-transparent">
              Writing Studio
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Luyện viết bài luận, thư tín và câu văn theo các tiêu chuẩn quốc tế hoặc tự nhập đề bài của bạn.
            Hỗ trợ đếm từ, quản lý thời gian và theo dõi tiến độ luyện tập trực quan.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-5 text-xs text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <FileCheck2 className="size-3.5 text-blue-400" />
              Chấm điểm và hướng dẫn theo tiêu chí chuẩn
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <PenTool className="size-3.5 text-sky-400" />
              Trình soạn thảo trực quan & đếm từ real-time
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <BookOpen className="size-3.5 text-amber-400" />
              Kho đề bài phong phú theo từng cấp độ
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
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/60 dark:border-slate-700/60"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <BookOpen className="size-3.5 text-blue-500" />
              <span>Thư viện đề</span>
              {topicsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                  {topicsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeMode("custom")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeMode === "custom"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/60 dark:border-slate-700/60"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileEdit className="size-3.5 text-sky-500" />
              <span>Tự nhập đề</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeMode("paraphrase")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeMode === "paraphrase"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/60 dark:border-slate-700/60"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Repeat className="size-3.5 text-amber-500" />
              <span>Viết câu & Paraphrase</span>
            </button>
          </div>

          {activeMode === "catalog" && (
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <span>Đang hiển thị:</span>
              <strong className="text-slate-900 dark:text-white font-bold">{topicsCount} đề luyện tập</strong>
            </div>
          )}
        </div>

        {/* ROW 2: COMPACT EXAM FILTER CHIPS (ONLY IN CATALOG MODE) */}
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
    </div>
  );
}
