"use client";

import { questionService } from "@/services/question.service";
import { useToastStore } from "@/stores/useToastStore";
import type { ParaphraseExercise } from "@/types/writing";
import {
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Repeat,
  Send,
} from "lucide-react";
import { useState } from "react";

export function WritingParaphraseStudio({
  exercises = [],
}: {
  exercises?: ParaphraseExercise[];
}) {
  const { addToast } = useToastStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState("");
  const currentExercise = exercises[currentIndex];

  if (!exercises.length || !currentExercise) {
    return (
      <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
        <div className="size-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-center justify-center mx-auto text-blue-600">
          <Repeat className="size-7" />
        </div>
        <p className="font-black text-slate-900 dark:text-white text-base">
          Chưa có bài tập viết câu
        </p>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          Danh sách bài luyện viết câu được cập nhật tự động từ ngân hàng câu hỏi điền khuyết (FILL_BLANK).
        </p>
      </div>
    );
  }

  const handleCheckAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) {
      addToast("Vui lòng nhập câu viết lại của bạn", "info");
      return;
    }
    try {
      const result = await questionService.grade({
        questionId: currentExercise.id,
        answerJson: { value: userInput, blanks: [userInput] },
      });
      setIsSubmitted(true);
      setIsCorrect(Boolean(result?.isCorrect));
      setFeedback(result?.explanation || "");
      addToast(
        result?.isCorrect ? "Chính xác." : "Chưa khớp đáp án hệ thống.",
        result?.isCorrect ? "success" : "info",
      );
    } catch (err: any) {
      addToast(err?.message || "Không thể chấm câu này.", "error");
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((idx) => idx + 1);
      setUserInput("");
      setIsSubmitted(false);
      setIsCorrect(false);
      setShowHint(false);
      setFeedback("");
    } else {
      addToast("Bạn đã hoàn thành các bài luyện viết câu.", "success");
    }
  };

  return (
    <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            Phòng Luyện Viết Câu & Paraphrase
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Câu {currentIndex + 1} / {exercises.length}
          </p>
        </div>

        <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-mono text-[10px] font-bold">
          {currentExercise.level}
        </span>
      </div>

      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
        <span className="text-[11px] font-bold text-slate-500 uppercase">Câu gốc:</span>
        <p className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
          "{currentExercise.original}"
        </p>
      </div>

      {(currentExercise.keyword || currentExercise.targetStructure) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {currentExercise.keyword ? (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
              <span className="font-bold uppercase text-[10px] text-amber-700 dark:text-amber-400">Từ khóa</span>
              <div className="text-sm font-black text-amber-900 dark:text-amber-200 mt-0.5">
                {currentExercise.keyword}
              </div>
            </div>
          ) : null}
          {currentExercise.targetStructure ? (
            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40">
              <span className="font-bold uppercase text-[10px] text-blue-700 dark:text-blue-400">Cấu trúc mục tiêu</span>
              <div className="text-xs font-semibold text-blue-900 dark:text-blue-200 mt-0.5">
                {currentExercise.targetStructure}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <form onSubmit={handleCheckAnswer} className="space-y-4">
        <textarea
          rows={3}
          value={userInput}
          onChange={(e) => {
            setUserInput(e.target.value);
            setIsSubmitted(false);
          }}
          placeholder="Nhập câu viết lại của bạn vào đây..."
          className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white font-medium focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none leading-relaxed"
        />

        {isSubmitted && (
          <div
            className={`p-4 rounded-2xl border text-xs space-y-2 ${
              isCorrect
                ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                : "bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200"
            }`}
          >
            <div className="flex items-center gap-2 font-black text-sm">
              {isCorrect ? (
                <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Lightbulb className="size-4 text-amber-600 dark:text-amber-400" />
              )}
              <span>{isCorrect ? "Chính xác" : "Đáp án gợi ý"}</span>
            </div>

            {currentExercise.sampleAnswers && currentExercise.sampleAnswers.length > 0 && (
              <div className="space-y-1 pt-1">
                {currentExercise.sampleAnswers.map((ans, idx) => (
                  <p key={idx} className="font-mono text-xs pl-2 border-l-2 border-blue-500">
                    • {ans}
                  </p>
                ))}
              </div>
            )}

            {(feedback || currentExercise.explanationVi) && (
              <p className="pt-1 text-xs opacity-90">{feedback || currentExercise.explanationVi}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setShowHint(!showHint)}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="size-3.5" />
            <span>{showHint ? "Ẩn gợi ý" : "Xem gợi ý"}</span>
          </button>

          {!isSubmitted ? (
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#162244] hover:bg-[#223668] text-white text-xs font-black shadow-md shadow-blue-900/10 cursor-pointer transition-all active:scale-98"
            >
              <Send className="size-3.5 text-blue-300" />
              <span>Kiểm tra</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#162244] hover:bg-[#223668] text-white text-xs font-black shadow-md shadow-blue-900/10 cursor-pointer transition-all active:scale-98"
            >
              <span>Câu tiếp theo</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
