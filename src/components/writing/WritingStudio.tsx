"use client";

import { questionService } from "@/services/question.service";
import { useToastStore } from "@/stores/useToastStore";
import type { WritingScoreResult, WritingTopic } from "@/types/writing";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  Loader2,
  PenTool,
  Save,
  Send,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface WritingStudioProps {
  topic: WritingTopic;
  onBackToCatalog: () => void;
  onSubmitResult: (result: WritingScoreResult) => void;
}

export function WritingStudio({
  topic,
  onBackToCatalog,
  onSubmitResult,
}: WritingStudioProps) {
  const { addToast } = useToastStore();

  const hasOutline = Boolean(topic.outlineIdeas && topic.outlineIdeas.length > 0);
  const hasVocab = Boolean(topic.suggestedVocab && topic.suggestedVocab.length > 0);
  const hasSample = Boolean(topic.sampleAnswer && topic.sampleAnswer.trim().length > 0);
  const hasAnyAssistant = hasOutline || hasVocab || hasSample;

  const defaultTab: "outline" | "vocab" | "sample" = hasOutline
    ? "outline"
    : hasVocab
      ? "vocab"
      : "sample";

  const [assistantTab, setAssistantTab] = useState<"outline" | "vocab" | "sample">(defaultTab);
  const [essayContent, setEssayContent] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  // Load local draft if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`lingoarena_draft_${topic.id}`);
      if (saved) {
        setEssayContent(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [topic.id]);

  // Count timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSecondsElapsed((sec) => sec + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning]);

  // Live word counter
  const wordsCount = useMemo(() => {
    return essayContent.trim().split(/\s+/).filter(Boolean).length;
  }, [essayContent]);

  const progressPercent = Math.min(
    100,
    Math.round((wordsCount / (topic.minWords || 1)) * 100),
  );

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(`lingoarena_draft_${topic.id}`, essayContent);
      addToast("Đã lưu bản nháp thành công vào trình duyệt.", "success");
    } catch {
      addToast("Không thể lưu bản nháp.", "error");
    }
  };

  const handleSubmitEssay = async () => {
    if (wordsCount < 10) {
      addToast("Vui lòng viết ít nhất 10 từ trước khi nộp bài.", "info");
      return;
    }

    setIsGrading(true);
    setIsTimerRunning(false);
    try {
      const result = await questionService.grade({
        questionId: topic.id,
        answerJson: { value: essayContent, text: essayContent },
      });

      const feedback = (result?.explanation || "Bài viết của bạn đã được gửi thành công.") as string;

      onSubmitResult({
        scoreLabel: result?.isCorrect ? "Đạt yêu cầu" : "Đã hoàn thành",
        wordCount: wordsCount,
        targetWords: topic.minWords,
        timeSpentSec: secondsElapsed,
        generalFeedbackVi: feedback,
      });

      addToast("Đã nộp bài viết thành công.", "success");
    } catch (err: any) {
      addToast(err?.message || "Không thể nộp bài viết.", "error");
      setIsTimerRunning(true);
    } finally {
      setIsGrading(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* STUDIO HEADER */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 backdrop-blur-xl sticky top-4 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-blue-600 transition-colors cursor-pointer bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="size-4" />
            <span>Thư viện đề</span>
          </button>

          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate max-w-sm lg:max-w-md">
                {topic.title}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider">
                {topic.examType}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {topic.category} · Yêu cầu:{" "}
              <strong>≥ {topic.minWords} từ</strong>
            </p>
          </div>
        </div>

        {/* TIMER & CONTROLS */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <Clock className="size-3.5 text-amber-500" />
            <span>{formatTime(secondsElapsed)}</span>
          </div>

          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Save className="size-3.5 text-blue-600" />
            <span className="hidden sm:inline">Lưu nháp</span>
          </button>
        </div>
      </div>

      {/* TWO-COLUMN WORKSPACE (5 cols : 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: PROMPT DETAILS & ASSISTANT GUIDES (5 / 12 COLS) */}
        <div className="lg:col-span-5 space-y-5">
          {/* PROMPT CARD */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Đề bài
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500">
                Trình độ: {topic.level}
              </span>
            </div>

            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line">
              {topic.prompt}
            </p>

            {topic.imageUrl && (
              <div className="pt-2 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <img src={topic.imageUrl} alt="Đề bài" className="w-full max-h-72 object-contain bg-slate-50 dark:bg-slate-800" />
              </div>
            )}

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Độ dài yêu cầu:</span>
              <strong className="text-blue-600 dark:text-blue-400 font-black">
                {topic.minWords} {topic.maxWords ? `- ${topic.maxWords}` : "+"} từ
              </strong>
            </div>
          </div>

          {/* ASSISTANT SUPPORT (Rendered only if data exists in the question) */}
          {hasAnyAssistant && (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {hasOutline && (
                  <button
                    type="button"
                    onClick={() => setAssistantTab("outline")}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      assistantTab === "outline"
                        ? "bg-[#162244] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                    }`}
                  >
                    <Lightbulb className="size-3.5 text-amber-400" />
                    <span>Dàn ý</span>
                  </button>
                )}

                {hasVocab && (
                  <button
                    type="button"
                    onClick={() => setAssistantTab("vocab")}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      assistantTab === "vocab"
                        ? "bg-[#162244] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                    }`}
                  >
                    <Sparkles className="size-3.5 text-blue-400" />
                    <span>Từ vựng</span>
                  </button>
                )}

                {hasSample && (
                  <button
                    type="button"
                    onClick={() => setAssistantTab("sample")}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      assistantTab === "sample"
                        ? "bg-[#162244] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                    }`}
                  >
                    <BookOpen className="size-3.5 text-sky-400" />
                    <span>Bài mẫu</span>
                  </button>
                )}
              </div>

              {/* TAB CONTENT */}
              <div className="min-h-56 max-h-96 overflow-y-auto pr-1 text-xs leading-relaxed space-y-3">
                {assistantTab === "outline" && hasOutline && (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase">
                      Gợi ý phát triển luận điểm:
                    </h4>
                    {topic.outlineIdeas.map((idea, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 font-medium text-slate-800 dark:text-slate-200 flex items-start gap-2"
                      >
                        <span className="size-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{idea}</span>
                      </div>
                    ))}
                  </div>
                )}

                {assistantTab === "vocab" && hasVocab && (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase">
                      Từ vựng gợi ý:
                    </h4>
                    {topic.suggestedVocab.map((voc, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white text-xs">
                            {voc.word}
                          </span>
                          {voc.level && (
                            <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[9px] font-black">
                              {voc.level}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 italic">
                          {voc.meaning}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {assistantTab === "sample" && hasSample && (
                  <div className="space-y-3">
                    {topic.sampleBand && (
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-black">
                          {topic.sampleBand}
                        </span>
                        <span className="text-[11px] text-slate-400">Tham khảo cấu trúc</span>
                      </div>
                    )}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 font-sans text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {topic.sampleAnswer}
                    </div>
                    {topic.sampleAnalysisVi && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50/60 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60">
                        💡 <strong>Phân tích:</strong> {topic.sampleAnalysisVi}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: ESSAY EDITOR & SUBMISSION (7 / 12 COLS) */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs space-y-4">
          {/* WORD COUNT PROGRESS BAR */}
          <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <PenTool className="size-4 text-blue-600" />
                <span>Trình Soạn Thảo Bài Viết</span>
              </span>

              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <span
                  className={
                    wordsCount >= topic.minWords
                      ? "text-blue-600 font-black"
                      : "text-amber-600"
                  }
                >
                  {wordsCount}
                </span>
                <span className="text-slate-400">
                  / {topic.minWords} từ tối thiểu
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  wordsCount >= topic.minWords ? "bg-blue-600" : "bg-amber-500"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* ESSAY TEXTAREA */}
          <textarea
            value={essayContent}
            onChange={(e) => setEssayContent(e.target.value)}
            placeholder="Bắt đầu viết bài của bạn tại đây..."
            rows={18}
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-900 dark:text-white font-sans text-sm sm:text-base leading-relaxed focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none resize-y min-h-[380px]"
          />

          {/* SUBMIT BUTTON & STATUS */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {wordsCount < topic.minWords ? (
                <span className="text-amber-600 font-semibold">
                  ⚠️ Còn thiếu {topic.minWords - wordsCount} từ để đạt độ dài tối thiểu
                </span>
              ) : (
                <span className="text-blue-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="size-4" /> Đã đạt yêu cầu độ dài bài viết
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isGrading || wordsCount < 10}
              onClick={handleSubmitEssay}
              className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer ${
                isGrading || wordsCount < 10
                  ? "bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed"
                  : "bg-[#162244] hover:bg-[#223668] text-white shadow-blue-900/10 active:scale-98"
              }`}
            >
              {isGrading ? (
                <>
                  <Loader2 className="size-4 animate-spin text-blue-300" />
                  <span>Đang nộp bài...</span>
                </>
              ) : (
                <>
                  <Send className="size-4 text-blue-300" />
                  <span>Nộp bài viết</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
