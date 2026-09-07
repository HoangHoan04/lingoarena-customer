"use client";

import type { WritingTopic } from "@/types/writing";
import { useToastStore } from "@/stores/useToastStore";
import { Clock, FileEdit, PenTool, Sparkles, Target } from "lucide-react";
import { useState } from "react";

interface WritingCustomPromptCardProps {
  onStartCustomTopic: (topic: WritingTopic) => void;
}

export function WritingCustomPromptCard({
  onStartCustomTopic,
}: WritingCustomPromptCardProps) {
  const { addToast } = useToastStore();

  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [minWords, setMinWords] = useState(250);
  const [timeLimitMin, setTimeLimitMin] = useState(40);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!prompt.trim()) {
      addToast("Vui lòng nhập nội dung đề bài bạn muốn viết", "error");
      return;
    }

    const customTopic: WritingTopic = {
      id: `custom-${Date.now()}`,
      title: title.trim() || (prompt.trim().length > 60 ? `${prompt.trim().slice(0, 60)}...` : prompt.trim()),
      examType: "GENERAL",
      category: "Đề tự nhập",
      level: "B2",
      prompt: prompt.trim(),
      minWords: Number(minWords) || 150,
      timeLimitMin: Number(timeLimitMin) || 40,
      tags: ["Tự nhập đề"],
      outlineIdeas: [],
      suggestedVocab: [],
      sampleBand: "",
      sampleAnswer: "",
      sampleAnalysisVi: "",
    };

    onStartCustomTopic(customTopic);
  };

  return (
    <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xs space-y-6">
      <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-xs font-black uppercase tracking-wider">
          <Sparkles className="size-3.5 text-blue-600" />
          <span>Luyện Viết Tự Do</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
          Luyện Viết Với Đề Bài Của Riêng Bạn
        </h3>
        <p className="text-xs sm:text-sm text-slate-500">
          Dán đề bài từ lớp học, tài liệu luyện thi hoặc công việc của bạn. Trình soạn thảo sẽ theo dõi số từ và thời gian hoàn thành theo đúng yêu cầu bạn đặt ra.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* TIÊU ĐỀ */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Tiêu đề bài viết (không bắt buộc)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Essay on Technology / Business Email / Cover Letter"
            className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
          />
        </div>

        {/* NỘI DUNG ĐỀ BÀI (*) */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>
              Nội dung đề bài / Yêu cầu viết <strong className="text-rose-500">*</strong>
            </span>
            <span className="text-[11px] text-slate-400 font-normal">Dán đề bài tại đây</span>
          </label>
          <textarea
            required
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Nhập hoặc dán toàn bộ câu hỏi/chủ đề bài viết tiếng Anh vào đây..."
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none leading-relaxed"
          />
        </div>

        {/* CẤU HÌNH DUNG LƯỢNG & THỜI GIAN */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="size-3.5 text-blue-600" />
              <span>Số từ tối thiểu</span>
            </label>
            <input
              type="number"
              min={30}
              max={2000}
              step={10}
              value={minWords}
              onChange={(e) => setMinWords(Number(e.target.value))}
              className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="size-3.5 text-amber-500" />
              <span>Thời gian giới hạn (phút)</span>
            </label>
            <input
              type="number"
              min={5}
              max={180}
              step={5}
              value={timeLimitMin}
              onChange={(e) => setTimeLimitMin(Number(e.target.value))}
              className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        <div className="pt-3">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#162244] hover:bg-[#223668] text-white font-black text-sm shadow-md shadow-blue-900/10 transition-all cursor-pointer"
          >
            <PenTool className="size-4 text-blue-300" />
            <span>Mở trình soạn thảo & bắt đầu viết</span>
          </button>
        </div>
      </form>
    </div>
  );
}
