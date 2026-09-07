"use client";

import UserAvatar from "@/components/common/UserAvatar";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { UserSpeakingProfile } from "@/types/speaking-room";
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
  AlertTriangle,
  AtSign,
  Calendar,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

interface SpeakingUsernameModalProps {
  isOpen: boolean;
  onSaveProfile: (profile: UserSpeakingProfile) => void;
  onClose?: () => void;
}

export function SpeakingUsernameModal({
  isOpen,
  onSaveProfile,
  onClose,
}: SpeakingUsernameModalProps) {
  const { addToast } = useToastStore();
  const { user } = useAuthStore();
  const genderAnchor = useComboboxAnchor();
  const levelAnchor = useComboboxAnchor();

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [dob, setDob] = useState("2000-01-01");
  const [level, setLevel] = useState("B1");

  useEffect(() => {
    if (user) {
      if (user.fullName || user.displayName || user.name) {
        setFullName(user.fullName || user.displayName || user.name || "");
      }
      const handle = (user.name || user.email?.split("@")[0] || "")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");
      if (handle) {
        setUsername(handle);
      }
    }
  }, [user]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanHandle = username.toLowerCase().trim().replace(/[^a-z0-9_]/g, "");
    if (!cleanHandle || cleanHandle.length < 3) {
      addToast("Username phải có ít nhất 3 ký tự (chữ thường, số hoặc dấu gạch dưới)", "error");
      return;
    }

    if (!fullName.trim()) {
      addToast("Vui lòng nhập Họ và tên hiển thị", "error");
      return;
    }

    // Use the real logged-in user's avatar from profile
    const avatarUrl = user?.avatarUrl || undefined;

    onSaveProfile({
      userId: user?.id,
      id: user?.id,
      username: cleanHandle,
      fullName: fullName.trim(),
      gender,
      dob,
      level,
      avatarUrl,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 my-8 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng"
          >
            <X className="size-4" />
          </button>
        )}

        {/* HEADER ICON & TITLE */}
        <div className="space-y-3 text-center">
          <div className="size-14 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center mx-auto shadow-md">
            <AtSign className="size-7" />
          </div>

          <h3 className="text-xl font-black text-slate-900 dark:text-white">
            Thiết Lập Username & Hồ Sơ Luyện Nói
          </h3>

          {/* EXACT MANDATORY NOTICE */}
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 text-left space-y-1.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-black uppercase tracking-wide">
              <ShieldAlert className="size-4" />
              <span>Thông Báo Bắt Buộc</span>
            </div>
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-semibold">
              Bạn cần đặt username để dùng các tính năng cộng đồng như trò chuyện, kết bạn và đấu từ vựng. Đây sẽ là <strong>@handle</strong> duy nhất của bạn.
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">
              * Thông tin này chỉ có thể thiết lập một lần và không thể thay đổi sau này.
            </p>
          </div>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* REAL USER AVATAR PREVIEW */}
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
            <div className="size-13 rounded-full overflow-hidden border-2 border-blue-600/40 shadow-xs shrink-0">
              <UserAvatar
                src={user?.avatarUrl}
                name={fullName || user?.name || "Bạn"}
                fallbackClassName="w-full h-full flex items-center justify-center bg-blue-700 text-white font-black text-lg"
              />
            </div>
            <div className="space-y-0.5">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Ảnh đại diện tài khoản</span>
                {user?.avatarUrl ? (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-1.5 py-0.2 rounded-full">
                    Đã liên kết
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 rounded-full">
                    Mặc định
                  </span>
                )}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                {user?.avatarUrl
                  ? "Sử dụng ảnh đại diện thật từ tài khoản LingoArena của bạn."
                  : "Chưa có ảnh, hệ thống tự động tạo avatar chữ cái theo tên bạn."}
              </p>
            </div>
          </div>

          {/* USERNAME */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Username (@handle duy nhất) <strong className="text-rose-500">*</strong></span>
              <span className="text-[10px] text-slate-400 font-normal">Chữ thường, số, dấu _</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 text-sm">@</span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                placeholder="vidu: sarah_99 hoặc minhtuan"
                className="w-full h-12 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* FULL NAME */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Họ và tên hiển thị <strong className="text-rose-500">*</strong>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh Tuấn"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* GENDER & DOB */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Giới tính <strong className="text-rose-500">*</strong>
              </label>
              <Combobox
                value={gender}
                onValueChange={(val) => setGender((val || "other") as any)}
              >
                <div ref={genderAnchor} className="w-full">
                  <ComboboxTrigger className="flex h-12 w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none">
                    <ComboboxValue>
                      {gender === "male" ? "Nam (Male)" : gender === "female" ? "Nữ (Female)" : "Khác (Other)"}
                    </ComboboxValue>
                  </ComboboxTrigger>
                </div>
                <ComboboxContent anchor={genderAnchor} className="min-w-0 w-[--anchor-width] z-50">
                  <ComboboxList>
                    <ComboboxItem value="male">Nam (Male)</ComboboxItem>
                    <ComboboxItem value="female">Nữ (Female)</ComboboxItem>
                    <ComboboxItem value="other">Khác (Other)</ComboboxItem>
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Ngày sinh <strong className="text-rose-500">*</strong>
              </label>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full h-12 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold focus:border-blue-600 focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* ENGLISH LEVEL */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Trình độ tiếng Anh tự đánh giá
            </label>
            <Combobox
              value={level}
              onValueChange={(val) => setLevel(String(val || "B1"))}
            >
              <div ref={levelAnchor} className="w-full">
                <ComboboxTrigger className="flex h-12 w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none">
                  <ComboboxValue>
                    {level === "A1" ? "🌱 A1 - Mới bắt đầu" :
                     level === "A2" ? "🌿 A2 - Cơ bản" :
                     level === "B1" ? "⚡ B1 - Giao tiếp hàng ngày" :
                     level === "B2" ? "🔥 B2 - Trôi chảy, tự tin" :
                     level === "C1" ? "🚀 C1 - Nâng cao, chuyên nghiệp" : level}
                  </ComboboxValue>
                </ComboboxTrigger>
              </div>
              <ComboboxContent anchor={levelAnchor} className="min-w-0 w-[--anchor-width] z-50">
                <ComboboxList>
                  <ComboboxItem value="A1">🌱 A1 - Mới bắt đầu</ComboboxItem>
                  <ComboboxItem value="A2">🌿 A2 - Cơ bản</ComboboxItem>
                  <ComboboxItem value="B1">⚡ B1 - Giao tiếp hàng ngày</ComboboxItem>
                  <ComboboxItem value="B2">🔥 B2 - Trôi chảy, tự tin</ComboboxItem>
                  <ComboboxItem value="C1">🚀 C1 - Nâng cao, chuyên nghiệp</ComboboxItem>
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>

          {/* ACTIONS */}
          <div className="pt-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-black text-sm sm:text-base shadow-xl shadow-blue-700/25 transition-all hover:scale-101 cursor-pointer active:scale-98"
            >
              <CheckCircle2 className="size-5" />
              <span>Xác nhận thông tin & Vào phòng nói</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
