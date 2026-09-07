"use client";

import type { WritingScoreResult, WritingTopic } from "@/types/writing";
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  FileCheck,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { useState } from "react";

interface WritingFeedbackReportProps {
  topic: WritingTopic;
  result: WritingScoreResult;
  onRetry: () => void;
  onBackToCatalog: () => void;
}

export function WritingFeedbackReport({
  topic,
  result,
  onRetry,
  onBackToCatalog,
}: WritingFeedbackReportProps) {
  const hasErrors = Boolean(result.errors && result.errors.length > 0);
  const hasUpgrades = Boolean(result.vocabUpgrades && result.vocabUpgrades.length > 0);
  const hasCriteria = Boolean(result.criteria);

  const [activeTab, setActiveTab] = useState<"feedback" | "errors" | "upgrades">("feedback");

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}m ${s}s`;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      {/* HEADER BANNER - LingoArena Navy Blue */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#0c162c] via-[#162244] to-[#0f1d3d] text-white p-6 sm:p-10 border border-blue-900/40 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-blue-900/40 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
              <Sparkles className="size-3.5 text-blue-400" />
              <span>Kết Quả Bài Viết</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {topic.title}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Dạng bài: {topic.category} · Yêu cầu: ≥ {topic.minWords} từ
            </p>
          </div>

          {/* STATUS / SCORE BADGE */}
          <div className="text-center p-4 rounded-2xl bg-[#0f1b38] border border-blue-800/60 shadow-lg shrink-0">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-400">
              Trạng thái
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white mt-0.5">
              {result.scoreLabel}
            </div>
          </div>
        </div>

        {/* QUICK STATS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-slate-400">Số từ đã viết</span>
            <div className="text-base font-black text-white flex items-center gap-1.5">
              <Target className="size-4 text-blue-400" />
              <span>{result.wordCount} từ</span>
              <span className="text-xs text-slate-400 font-normal">/ {result.targetWords} từ</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-slate-400">Thời gian làm bài</span>
            <div className="text-base font-black text-white flex items-center gap-1.5">
              <Clock className="size-4 text-amber-400" />
              <span>{formatTime(result.timeSpentSec)}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1 col-span-2 sm:col-span-1">
            <span className="text-slate-400">Độ dài đạt chuẩn</span>
            <div className="text-base font-black text-white flex items-center gap-1.5">
              <FileCheck className="size-4 text-emerald-400" />
              <span>{result.wordCount >= result.targetWords ? "Đủ số từ" : "Chưa đủ số từ"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* DETAILED FEEDBACK REPORT CARD */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-6">
        {/* TAB SWITCHER IF DIAGNOSTICS EXIST */}
        {(hasErrors || hasUpgrades) && (
          <div className="flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => setActiveTab("feedback")}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "feedback"
                  ? "bg-[#162244] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Nhận xét bài viết
            </button>

            {hasErrors && (
              <button
                type="button"
                onClick={() => setActiveTab("errors")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "errors"
                    ? "bg-[#162244] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Lỗi cần sửa ({result.errors?.length})
              </button>
            )}

            {hasUpgrades && (
              <button
                type="button"
                onClick={() => setActiveTab("upgrades")}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "upgrades"
                    ? "bg-[#162244] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Gợi ý từ vựng ({result.vocabUpgrades?.length})
              </button>
            )}
          </div>
        )}

        {/* FEEDBACK CONTENT */}
        {activeTab === "feedback" && (
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <FileCheck className="size-4 text-blue-600" />
              <span>Đánh giá & Nhận xét</span>
            </h3>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {result.generalFeedbackVi || "Bài viết của bạn đã được ghi nhận vào hệ thống."}
            </div>

            {/* CRITERIA BREAKDOWN IF PROVIDED BY BACKEND */}
            {hasCriteria && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {result.criteria?.taskResponse && (
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>1. Task Response / Achievement</span>
                      <span className="text-blue-600 font-mono">
                        {result.criteria.taskResponse.score} / {result.criteria.taskResponse.maxScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {result.criteria.taskResponse.feedback}
                    </p>
                  </div>
                )}

                {result.criteria?.coherenceCohesion && (
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>2. Coherence & Cohesion</span>
                      <span className="text-blue-600 font-mono">
                        {result.criteria.coherenceCohesion.score} / {result.criteria.coherenceCohesion.maxScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {result.criteria.coherenceCohesion.feedback}
                    </p>
                  </div>
                )}

                {result.criteria?.lexicalResource && (
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>3. Lexical Resource</span>
                      <span className="text-blue-600 font-mono">
                        {result.criteria.lexicalResource.score} / {result.criteria.lexicalResource.maxScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {result.criteria.lexicalResource.feedback}
                    </p>
                  </div>
                )}

                {result.criteria?.grammaticalAccuracy && (
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>4. Grammatical Range & Accuracy</span>
                      <span className="text-blue-600 font-mono">
                        {result.criteria.grammaticalAccuracy.score} / {result.criteria.grammaticalAccuracy.maxScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {result.criteria.grammaticalAccuracy.feedback}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ERRORS TAB */}
        {activeTab === "errors" && hasErrors && (
          <div className="space-y-3">
            {result.errors?.map((err, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="size-4" />
                  <span className="line-through">{err.originalText}</span>
                  <span>→</span>
                  <span className="font-black text-emerald-700 dark:text-emerald-300">
                    {err.correctedText}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {err.explanationVi}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* VOCAB UPGRADES TAB */}
        {activeTab === "upgrades" && hasUpgrades && (
          <div className="space-y-3">
            {result.vocabUpgrades?.map((upg, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800 dark:text-slate-200">{upg.originalPhrase}</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-mono text-[10px]">
                    {upg.level}
                  </span>
                </div>
                <div className="text-sm font-black text-blue-600 dark:text-blue-400">
                  → {upg.upgradedPhrase}
                </div>
                <p className="text-xs text-slate-500">{upg.explanationVi}</p>
              </div>
            ))}
          </div>
        )}

        {/* BOTTOM ACTION BUTTONS */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Quay lại thư viện đề</span>
          </button>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#162244] hover:bg-[#223668] text-white text-xs font-black shadow-md shadow-blue-900/10 transition-all cursor-pointer active:scale-98"
          >
            <RotateCcw className="size-4 text-blue-300" />
            <span>Viết lại đề này</span>
          </button>
        </div>
      </div>
    </div>
  );
}
