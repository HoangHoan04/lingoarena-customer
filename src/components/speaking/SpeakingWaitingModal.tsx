"use client";

import UserAvatar from "@/components/common/UserAvatar";
import { useToastStore } from "@/stores/useToastStore";
import type { SpeakingRoom, UserSpeakingProfile } from "@/types/speaking-room";
import { CheckCircle2, Clock, Loader2, Radio, ShieldAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

interface SpeakingWaitingModalProps {
  isOpen: boolean;
  room: SpeakingRoom;
  currentUserProfile: UserSpeakingProfile;
  onApproved: () => void;
  onRejected: (reason?: string) => void;
  onCancel: () => void;
}

export function SpeakingWaitingModal({
  isOpen,
  room,
  currentUserProfile,
  onApproved,
  onRejected,
  onCancel,
}: SpeakingWaitingModalProps) {
  const { addToast } = useToastStore();
  const socketRef = useRef<Socket | null>(null);
  const [status, setStatus] = useState<"connecting" | "waiting" | "approved" | "rejected">(
    "connecting",
  );
  const [statusMessage, setStatusMessage] = useState(
    "Đang kết nối và gửi yêu cầu vào phòng...",
  );
  const [requestId, setRequestId] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;

    setStatus("connecting");
    setStatusMessage("Đang kết nối tới máy chủ phòng luyện nói...");

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4300/api";
    const socketUrl = apiUrl.replace(/\/api\/?$/, "");

    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      auth: {
        token: typeof window !== "undefined" ? localStorage.getItem("token") || "" : "",
      },
      reconnectionAttempts: 4,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus("waiting");
      setStatusMessage("Đã gửi yêu cầu. Vui lòng chờ Chủ phòng duyệt...");

      socket.emit("requestJoinSpeakingRoom", {
        roomId: room.id,
        user: {
          id: currentUserProfile.userId || currentUserProfile.id || `user-${currentUserProfile.username}`,
          name: currentUserProfile.fullName,
          username: currentUserProfile.username,
          avatarUrl: currentUserProfile.avatarUrl || undefined,
          level: currentUserProfile.level,
          gender: currentUserProfile.gender,
          dob: currentUserProfile.dob,
          isHost: false,
        },
      });
    });

    socket.on("waitingForHostApproval", (data: { requestId?: string; message?: string }) => {
      setStatus("waiting");
      if (data?.requestId) setRequestId(data.requestId);
      if (data?.message) setStatusMessage(data.message);
    });

    socket.on("joinRequestApproved", () => {
      setStatus("approved");
      setStatusMessage("Chủ phòng đã chấp nhận yêu cầu!");
      addToast("Chủ phòng đã duyệt! Đang vào phòng...", "success");
      setTimeout(() => {
        socket.disconnect();
        onApproved();
      }, 700);
    });

    socket.on("joinRequestRejected", (data: { reason?: string }) => {
      setStatus("rejected");
      const reason = data?.reason || "Chủ phòng đã từ chối yêu cầu tham gia.";
      setStatusMessage(reason);
      addToast(reason, "error");
      setTimeout(() => {
        socket.disconnect();
        onRejected(reason);
      }, 1500);
    });

    return () => {
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [isOpen, room.id, currentUserProfile]);

  if (!isOpen) return null;

  const handleCancelClick = () => {
    if (socketRef.current?.connected && requestId) {
      socketRef.current.emit("cancelJoinRequest", { requestId, roomId: room.id });
    }
    if (socketRef.current?.connected) {
      socketRef.current.disconnect();
    }
    onCancel();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-6 shadow-2xl relative text-center">
        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={handleCancelClick}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Hủy yêu cầu"
        >
          <X className="size-4" />
        </button>

        {/* RADAR PULSE / WAITING ANIMATION */}
        <div className="relative size-24 mx-auto flex items-center justify-center my-2">
          {status === "waiting" || status === "connecting" ? (
            <>
              <div className="absolute inset-0 rounded-full bg-blue-600/20 dark:bg-blue-500/20 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-blue-600/30 dark:bg-blue-500/30 animate-pulse" />
              <div className="relative size-16 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-700/30">
                <Radio className="size-8 animate-pulse text-white" />
              </div>
            </>
          ) : status === "approved" ? (
            <div className="size-18 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 animate-in zoom-in-95">
              <CheckCircle2 className="size-10 text-white" />
            </div>
          ) : (
            <div className="size-18 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-600/30 animate-in zoom-in-95">
              <ShieldAlert className="size-10 text-white" />
            </div>
          )}
        </div>

        {/* TITLE & ROOM INFO */}
        <div className="space-y-2">
          <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
            {status === "approved"
              ? "Được Duyệt Tham Gia!"
              : status === "rejected"
              ? "Yêu Cầu Bị Từ Chối"
              : "Đang Chờ Chủ Phòng Duyệt"}
          </h3>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">
                {room.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] font-black uppercase shrink-0">
                {room.level}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Chủ đề: <strong className="text-slate-700 dark:text-slate-300">{room.topic}</strong></span>
              <span>Mã: <strong className="font-mono text-blue-700 dark:text-blue-400">{room.roomCode || room.id.slice(0, 8).toUpperCase()}</strong></span>
            </div>
          </div>
        </div>

        {/* STATUS NOTICE */}
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          {(status === "connecting" || status === "waiting") && (
            <Loader2 className="size-3.5 animate-spin text-blue-600 shrink-0" />
          )}
          <p className="leading-snug">{statusMessage}</p>
        </div>

        {/* APPLICANT IDENTITY PREVIEW */}
        <div className="flex items-center justify-center gap-2.5 pt-1 text-xs text-slate-500">
          <div className="size-6 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700">
            <UserAvatar
              src={currentUserProfile.avatarUrl}
              name={currentUserProfile.fullName}
              fallbackClassName="w-full h-full flex items-center justify-center bg-blue-700 text-white font-black text-[9px]"
            />
          </div>
          <span>Gửi dưới tên: <strong className="text-slate-800 dark:text-slate-200">{currentUserProfile.fullName}</strong> (@{currentUserProfile.username})</span>
        </div>

        {/* ACTIONS */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleCancelClick}
            className="w-full py-3 px-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
          >
            Hủy yêu cầu & Quay lại sảnh
          </button>
        </div>
      </div>
    </div>
  );
}
