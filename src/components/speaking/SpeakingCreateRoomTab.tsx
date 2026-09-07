"use client";

import { useToastStore } from "@/stores/useToastStore";
import type { QuestionLookup } from "@/types/question";
import type { SpeakingLevel, SpeakingRoom } from "@/types/speaking-room";
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import {
  Flame,
  Globe2,
  KeyRound,
  Lock,
  Mic,
  PlusCircle,
  Radio,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

interface SpeakingCreateRoomTabProps {
  topics: QuestionLookup[];
  onCreateRoom: (newRoomData: Partial<SpeakingRoom>) => void;
}

export function SpeakingCreateRoomTab({ topics, onCreateRoom }: SpeakingCreateRoomTabProps) {
  const { addToast } = useToastStore();
  const topicAnchor = useComboboxAnchor();

  const [roomName, setRoomName] = useState("");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<SpeakingLevel>("B1-B2");
  const [maxParticipants, setMaxParticipants] = useState<number>(4);
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [password, setPassword] = useState("");
  const [tagsInput, setTagsInput] = useState("Luyện phản xạ, Tự tin");

  const sampleTitles = [
    "☕ Cà phê sáng luyện phản xạ tự nhiên",
    "🎯 Mock Test IELTS Speaking Part 1 & 2",
    "🌱 Luyện phát âm chuẩn IPA cho người mới",
    "💼 Tiếng Anh giao tiếp phỏng vấn & công sở",
  ];

  useEffect(() => {
    if (!topic && topics[0]?.name) setTopic(topics[0].name);
  }, [topics, topic]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();

    if (!roomName.trim()) {
      addToast("Vui lòng nhập tên phòng luyện nói (*)", "error");
      return;
    }
    if (!topic.trim()) {
      addToast("Vui lòng chọn chủ đề thảo luận", "error");
      return;
    }

    if (isPrivate && !password.trim()) {
      addToast("Vui lòng đặt mật khẩu cho phòng riêng tư", "error");
      return;
    }

    const tags = tagsInput
      .split(/[,#]/)
      .map((t) => t.trim())
      .filter(Boolean);

    onCreateRoom({
      name: roomName.trim(),
      topic,
      level,
      maxParticipants,
      isPrivate,
      password: isPrivate ? password.trim() : undefined,
      tags: tags.length > 0 ? tags : ["Voice Chat", "Tiếng Anh"],
    });
  };

  const levelOptions: {
    key: SpeakingLevel;
    label: string;
    cefr: string;
    badge: string;
    desc: string;
  }[] = [
    {
      key: "A1-A2",
      label: "Sơ cấp",
      cefr: "A1 - A2",
      badge: "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
      desc: "Nói chậm, từ vựng cơ bản",
    },
    {
      key: "B1-B2",
      label: "Trung cấp",
      cefr: "B1 - B2",
      badge: "border-sky-500/30 text-sky-600 dark:text-sky-400 bg-sky-500/10",
      desc: "Giao tiếp trôi chảy, phản xạ",
    },
    {
      key: "C1-C2",
      label: "Nâng cao",
      cefr: "C1 - C2",
      badge: "border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10",
      desc: "Thảo luận chuyên sâu, tự nhiên",
    },
    {
      key: "ALL",
      label: "Mọi cấp độ",
      cefr: "All Levels",
      badge: "border-blue-500/30 text-blue-700 dark:text-blue-300 bg-blue-500/10",
      desc: "Ai cũng có thể tham gia",
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: ROOM CREATION FORM (7 COLS) */}
      <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="size-3.5" />
            <span>Thiết Lập Phòng Luyện Nói</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Tạo Phòng Trò Chuyện Trực Tuyến
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Bạn sẽ là Chủ phòng (Host), có quyền quản lý người tham gia, phân quyền phát biểu và điều phối chủ đề.
          </p>
        </div>

        <form onSubmit={handleCreate} className="space-y-5">
          {/* 1. TÊN PHÒNG & GỢI Ý NHANH */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>
                Tên Phòng Nói Chuyện <strong className="text-rose-500">*</strong>
              </span>
              <span className="text-[11px] text-slate-400 font-normal">Tối đa 60 ký tự</span>
            </label>

            <input
              type="text"
              required
              maxLength={60}
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Ví dụ: ☕ Cà phê sáng luyện phản xạ IELTS 6.5+"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
            />

            {/* Quick Title Templates */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-semibold">Gợi ý nhanh:</span>
              {sampleTitles.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRoomName(t)}
                  className="px-2 py-0.5 rounded-lg text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 transition-colors text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* 2. CHỦ ĐỀ THẢO LUẬN */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Chủ đề thảo luận <strong className="text-rose-500">*</strong>
            </label>
            <Combobox
              value={topic}
              onValueChange={(val) => setTopic(String(val || ""))}
            >
              <div ref={topicAnchor} className="w-full">
                <ComboboxTrigger className="flex h-12 w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none">
                  <ComboboxValue>
                    {topic || (!topics.length ? "Chưa có chủ đề trên hệ thống" : "Chọn chủ đề thảo luận")}
                  </ComboboxValue>
                </ComboboxTrigger>
              </div>
              <ComboboxContent anchor={topicAnchor} className="min-w-0 w-[--anchor-width] z-50">
                <ComboboxList>
                  {!topics.length && <ComboboxItem value="">Chưa có chủ đề trên hệ thống</ComboboxItem>}
                  {topics.map((t) => (
                    <ComboboxItem key={t.id || t.name} value={t.name}>
                      {t.name}
                    </ComboboxItem>
                  ))}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>

          {/* 3. TRÌNH ĐỘ CEFR (VISUAL CHIPS) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Trình độ đề xuất
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {levelOptions.map((lvl) => {
                const isSelected = level === lvl.key;
                return (
                  <button
                    key={lvl.key}
                    type="button"
                    onClick={() => setLevel(lvl.key)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-1 ${
                      isSelected
                        ? "border-blue-700 bg-blue-50/80 dark:bg-blue-950/50 ring-2 ring-blue-500/20 shadow-xs"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:border-blue-400"
                    }`}
                  >
                    <span
                      className={`text-xs font-black ${
                        isSelected
                          ? "text-blue-700 dark:text-blue-300"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {lvl.label}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">({lvl.cefr})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. SỐ LƯỢNG THÀNH VIÊN TỐI ĐA */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Số lượng thành viên tối đa
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[2, 4, 6, 8].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setMaxParticipants(num)}
                  className={`py-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    maxParticipants === num
                      ? "border-blue-700 bg-blue-700 text-white shadow-sm shadow-blue-700/30"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400"
                  }`}
                >
                  <Users className="size-3.5" />
                  <span>{num} người {num === 2 ? "(1v1)" : ""}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 5. PHÒNG RIÊNG TƯ & MẬT KHẨU */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Lock className="size-3.5 text-amber-500" />
                  <span>Cài đặt phòng riêng tư</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Chỉ những ai có mật khẩu mới có thể tham gia vào phòng
                </p>
              </div>

              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="size-5 rounded text-blue-700 focus:ring-blue-600 cursor-pointer accent-blue-700"
              />
            </div>

            {isPrivate && (
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mật khẩu phòng <strong className="text-rose-500">*</strong>
                </label>
                <input
                  type="password"
                  required={isPrivate}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-2xl bg-linear-to-r from-blue-700 to-indigo-800 hover:from-blue-600 hover:to-indigo-700 text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-blue-900/30 transition-all hover:scale-101 active:scale-99 cursor-pointer"
          >
            <PlusCircle className="size-4" />
            <span>Khởi Tạo Phòng & Tham Gia Ngay</span>
          </button>
        </form>
      </div>

      {/* RIGHT COLUMN: LIVE CARD PREVIEW (5 COLS) */}
      <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-6 shadow-sm space-y-4 sticky top-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Radio className="size-3.5 text-blue-700 dark:text-blue-400" />
            <span>Xem Trước Thẻ Phòng (Live Preview)</span>
          </div>
          <span className="text-[10px] font-mono text-blue-700 dark:text-blue-400 font-bold">Thời gian thực</span>
        </div>

        {/* MOCK PREVIEW CARD */}
        <div className="rounded-3xl border-2 border-blue-600/70 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/20">
                <span className="size-1.5 rounded-full bg-blue-600" />
                <span>{level === "ALL" ? "Mọi cấp độ" : level}</span>
              </span>

              {isPrivate ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                  <Lock className="size-2.5" />
                  <span>Riêng tư</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>Voice Live</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-xs font-mono font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">
              <Users className="size-3 text-blue-600 dark:text-blue-400" />
              <span>
                <strong className="text-blue-700 dark:text-blue-300 font-black">1</strong>/{maxParticipants}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
              {roomName || "Tên phòng luyện nói của bạn..."}
            </h3>
            <div className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
              <span>Chủ đề:</span>
              <span className="text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px]">
                {topic || "Chủ đề đã chọn"}
              </span>
            </div>
          </div>

          {/* Mock Stage Seats */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-400">Thành viên:</span>
              <span className="text-blue-700 dark:text-blue-400 font-bold text-[10px]">Bạn (Chủ phòng)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="size-10 rounded-full border-2 border-blue-700 bg-blue-100 dark:bg-blue-950 flex items-center justify-center font-black text-blue-700 dark:text-blue-300 text-xs">
                YOU
              </div>
              {Array.from({ length: Math.min(3, maxParticipants - 1) }).map((_, idx) => (
                <div
                  key={idx}
                  className="size-10 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 text-xs"
                >
                  +
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black uppercase tracking-wider text-center shadow-md shadow-blue-700/25">
              Tham Gia Ngay
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-200 space-y-1.5">
          <div className="font-bold flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-blue-700 dark:text-blue-400" />
            <span>Mẹo dành cho Chủ phòng (Host)</span>
          </div>
          <p className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
            Bạn có thể chia sẻ đường dẫn phòng cho bạn bè tham gia ngay. Hãy bắt đầu bằng lời chào thân thiện để mọi người cùng tự tin nói nhé!
          </p>
        </div>
      </div>
    </div>
  );
}
