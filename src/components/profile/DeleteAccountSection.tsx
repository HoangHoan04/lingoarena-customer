"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

interface DeleteAccountSectionProps {
  email: string;
}

/** Cho người dùng tự xoá tài khoản; dữ liệu cá nhân được ẩn danh ở máy chủ. */
export default function DeleteAccountSection({ email }: DeleteAccountSectionProps) {
  const { addToast } = useToastStore();
  const { clearAuth } = useAuthStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const canSubmit = confirmEmail.trim().toLowerCase() === (email || "").toLowerCase() && !loading;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    try {
      const res = await authService.deleteAccount({ confirmEmail: confirmEmail.trim(), password: password || undefined });
      addToast(res.message || "Tài khoản đã được xoá", "success");
      clearAuth();
      router.replace("/");
    } catch (err: any) {
      addToast(err?.message || "Không xoá được tài khoản.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lg:col-span-3 rounded-3xl p-6 sm:p-8 border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="size-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-lg font-black text-red-700 dark:text-red-400">Xoá tài khoản</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Email, tên, ảnh đại diện, số điện thoại và liên kết Google/Facebook sẽ bị xoá ngay và không khôi phục được.
            Kết quả học tập còn lại không còn gắn với danh tính của bạn.
          </p>
        </div>
      </div>

      {!open ? (
        <Button type="button" variant="outline" className="border-red-300 text-red-700 hover:bg-red-100" onClick={() => setOpen(true)}>
          <Trash2 className="size-4" /> Tôi muốn xoá tài khoản
        </Button>
      ) : (
        <form onSubmit={handleDelete} className="space-y-3 max-w-md">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Gõ lại email <span className="font-mono">{email}</span> để xác nhận
            <Input
              className="mt-1"
              type="email"
              autoComplete="off"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Mật khẩu hiện tại (bỏ trống nếu bạn chỉ đăng nhập bằng Google/Facebook)
            <Input
              className="mt-1"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={!canSubmit} className="bg-red-600 hover:bg-red-700 text-white">
              {loading ? "Đang xoá..." : "Xoá vĩnh viễn"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
