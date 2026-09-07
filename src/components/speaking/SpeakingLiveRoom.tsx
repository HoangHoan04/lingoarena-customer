"use client";

import UserAvatar from "@/components/common/UserAvatar";
import { useSpeakingSocket } from "@/hooks/useSpeakingSocket";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type {
  SpeakingParticipant,
  SpeakingRoom,
  UserSpeakingProfile,
} from "@/types/speaking-room";
import {
  Camera,
  CameraOff,
  Check,
  Clock,
  Copy,
  Crown,
  Hand,
  LayoutGrid,
  Lightbulb,
  Link as LinkIcon,
  LogOut,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Radio,
  Send,
  Share2,
  Smile,
  Sparkles,
  UserMinus,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";

interface SpeakingLiveRoomProps {
  room: SpeakingRoom;
  currentUserProfile: UserSpeakingProfile;
  onLeaveRoom: () => void;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  sender: string;
}

export function SpeakingLiveRoom({
  room,
  currentUserProfile,
  onLeaveRoom,
}: SpeakingLiveRoomProps) {
  const { addToast } = useToastStore();
  const { user: authUser } = useAuthStore();
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Determine if current user is Host
  const isCurrentUserHost = useMemo(() => {
    if (
      authUser?.id &&
      (room.hostId === authUser.id || room.hostUserId === authUser.id)
    ) {
      return true;
    }
    if (
      currentUserProfile.userId &&
      (room.hostId === currentUserProfile.userId || room.hostUserId === currentUserProfile.userId)
    ) {
      return true;
    }
    if (
      room.hostId === currentUserProfile.username ||
      room.hostId === `user-${currentUserProfile.username}`
    ) {
      return true;
    }
    if (
      room.participants?.some(
        (p) =>
          p.isHost &&
          (p.id === authUser?.id ||
            p.id === currentUserProfile.userId ||
            p.username === currentUserProfile.username)
      )
    ) {
      return true;
    }
    return false;
  }, [authUser?.id, room.hostId, room.hostUserId, room.participants, currentUserProfile]);

  // Room Code & Sharing
  const roomCode = room.roomCode || (room.id || "").slice(0, 8).toUpperCase();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyRoomCode = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      addToast(`Đã sao chép mã phòng: ${roomCode}`, "success");
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/speaking?room=${room.id}`;
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      addToast("Đã sao chép liên kết phòng! Gửi link này để bạn bè vào tham gia cùng.", "success");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  // Floating reactions state
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const triggerReactionBubble = (emoji: string, sender: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingEmojis((prev) => [...prev, { id, emoji, sender }]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== id));
    }, 2500);
  };

  // Icebreaker prompt selector
  const [selectedIcebreaker, setSelectedIcebreaker] = useState<string>(
    room.icebreakers?.[0] || ""
  );
  const icebreakerAnchor = useComboboxAnchor();

  // Realtime Socket Hook
  const {
    isConnected,
    liveParticipants,
    setLiveParticipants,
    liveChatMessages,
    pendingJoinRequests,
    respondJoinRequest,
    broadcastMediaState,
    sendChatMessage,
    sendReaction,
  } = useSpeakingSocket({
    roomId: room.id,
    currentUser: currentUserProfile,
    isHost: isCurrentUserHost,
    initialParticipants: [], // Real-time only: no phantom DB participants
    onRemoteReaction: (data) => {
      triggerReactionBubble(data.emoji, data.senderName);
    },
  });

  // Call timer
  const [durationSeconds, setDurationSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setDurationSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // View Mode: 'grid' (Zoom Gallery) | 'spotlight' (Active Speaker)
  const [viewMode, setViewMode] = useState<"grid" | "spotlight">("grid");

  // Media Controls (Camera, Mic, Screen Share)
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [isMySpeaking, setIsMySpeaking] = useState(false);

  // Media Stream Refs
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Chat & UI State
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  // 1. HARDWARE CAMERA INITIALIZATION & TOGGLING
  useEffect(() => {
    let stream: MediaStream | null = null;

    if (isCameraOn) {
      if (navigator.mediaDevices?.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: true, audio: false })
          .then((s) => {
            stream = s;
            localStreamRef.current = s;
            if (localVideoRef.current) {
              localVideoRef.current.srcObject = s;
            }
            broadcastMediaState({ isCameraOn: true });
          })
          .catch((err) => {
            console.warn("Camera permission denied or device not found:", err);
            setIsCameraOn(false);
            addToast("Không thể truy cập Camera (Quyền bị từ chối hoặc thiết bị bận).", "info");
          });
      }
    } else {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
      }
      broadcastMediaState({ isCameraOn: false });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isCameraOn, broadcastMediaState, addToast]);

  // 2. REAL MICROPHONE & WEB AUDIO VAD (VOICE ACTIVITY DETECTION)
  useEffect(() => {
    let micStream: MediaStream | null = null;

    if (!isMicMuted && typeof window !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true, video: false })
        .then((stream) => {
          micStream = stream;
          try {
            const AudioContextClass =
              window.AudioContext || (window as any).webkitAudioContext;
            const audioCtx = new AudioContextClass();
            audioContextRef.current = audioCtx;

            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            analyserRef.current = analyser;

            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            let speakingDebounce = false;

            const checkVolume = () => {
              if (!analyserRef.current) return;
              analyserRef.current.getByteFrequencyData(dataArray);

              let sum = 0;
              for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
              }
              const average = sum / bufferLength;

              // Threshold for voice detection
              const isVoiceDetected = average > 18;

              if (isVoiceDetected !== speakingDebounce) {
                speakingDebounce = isVoiceDetected;
                setIsMySpeaking(isVoiceDetected);
                broadcastMediaState({ isSpeaking: isVoiceDetected });
              }

              animFrameRef.current = requestAnimationFrame(checkVolume);
            };

            checkVolume();
          } catch (e) {
            console.warn("AudioContext initialization skipped:", e);
          }
        })
        .catch(() => {
          // Mic permission not granted
        });
    } else {
      setIsMySpeaking(false);
      broadcastMediaState({ isSpeaking: false });
    }

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (micStream) {
        micStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isMicMuted, broadcastMediaState]);

  // 3. SCREEN SHARE TOGGLE
  const handleToggleScreenShare = async () => {
    if (!isSharingScreen) {
      if (navigator.mediaDevices?.getDisplayMedia) {
        try {
          const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          screenStreamRef.current = screenStream;
          setIsSharingScreen(true);
          if (screenVideoRef.current) {
            screenVideoRef.current.srcObject = screenStream;
          }

          screenStream.getVideoTracks()[0].onended = () => {
            setIsSharingScreen(false);
            screenStreamRef.current = null;
          };

          addToast("Bắt đầu chia sẻ màn hình thành công!", "success");
        } catch (err: any) {
          if (err.name !== "NotAllowedError") {
            addToast("Không thể chia sẻ màn hình lúc này.", "error");
          }
        }
      }
    } else {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      setIsSharingScreen(false);
      addToast("Đã dừng chia sẻ màn hình.", "info");
    }
  };

  // Mic Toggle Action
  const handleToggleMic = () => {
    const nextMuted = !isMicMuted;
    setIsMicMuted(nextMuted);
    broadcastMediaState({ isMuted: nextMuted });
    addToast(nextMuted ? "Đã tắt micro" : "Đã bật micro", "info");
  };

  // Camera Toggle Action
  const handleToggleCamera = () => {
    const nextCamera = !isCameraOn;
    setIsCameraOn(nextCamera);
    addToast(nextCamera ? "Đã bật camera" : "Đã tắt camera", "info");
  };

  // Hand Toggle Action
  const handleToggleHand = () => {
    const nextHand = !isHandRaised;
    setIsHandRaised(nextHand);
    broadcastMediaState({ hasHandRaised: nextHand });
    if (nextHand) {
      sendReaction("✋");
      triggerReactionBubble("✋", currentUserProfile.fullName);
    }
    addToast(nextHand ? "Đã giơ tay phát biểu ✋" : "Đã hạ tay", "info");
  };

  // Reaction Click
  const handleSendReaction = (emoji: string) => {
    sendReaction(emoji);
    triggerReactionBubble(emoji, currentUserProfile.fullName);
    setShowReactionPicker(false);
  };

  // Chat Send
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChatMessage(chatInput);
    setChatInput("");
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Find who is active speaker for spotlight
  const activeSpeaker =
    liveParticipants.find((p) => p.isSpeaking && p.username !== currentUserProfile.username) ||
    (isMySpeaking
      ? {
          name: currentUserProfile.fullName,
          username: currentUserProfile.username,
          avatarUrl: currentUserProfile.avatarUrl,
          level: currentUserProfile.level,
        }
      : null);

  return (
    <div className="space-y-4 pb-28 relative select-none">
      {/* FLOATING EMOJI BUBBLES */}
      <div className="fixed bottom-24 right-10 z-50 pointer-events-none flex flex-col-reverse items-end gap-2">
        {floatingEmojis.map((item) => (
          <div
            key={item.id}
            className="animate-in fade-in slide-in-from-bottom-6 duration-300 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white shadow-xl border border-white/20 text-xs font-bold"
          >
            <span className="text-xl">{item.emoji}</span>
            <span>{item.sender}</span>
          </div>
        ))}
      </div>

      {/* 1. TOP HEADER (ZOOM BAR) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 sticky top-4 z-40">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center font-black shadow-xs">
            <Radio className="size-5 text-blue-700 dark:text-blue-400 animate-pulse" />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
                {room.name}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] font-black uppercase">
                {room.level}
              </span>
              {isConnected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>Realtime Live</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                  <span>Đang kết nối...</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
              <span>
                Chủ đề: <strong className="text-slate-800 dark:text-slate-200">{room.topic}</strong>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Users className="size-3 text-blue-600 dark:text-blue-400" />
                <strong>{liveParticipants.length + 1}</strong>/{room.maxParticipants} người
              </span>
              <span>·</span>
              <span className="flex items-center gap-1 font-mono text-blue-700 dark:text-blue-400 font-bold">
                <Clock className="size-3" />
                <span>{formatTimer(durationSeconds)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* HEADER ACTIONS: ROOM CODE BADGE, VIEW SWITCHER, COPY LINK & LEAVE */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* ROOM CODE BADGE WITH 1-CLICK COPY */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800/80 text-blue-900 dark:text-blue-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">Mã:</span>
            <span className="font-mono font-black text-xs sm:text-sm text-blue-700 dark:text-blue-300 tracking-wider">
              {roomCode}
            </span>
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="p-1 rounded-md hover:bg-blue-200/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 transition-colors cursor-pointer"
              title="Sao chép mã phòng"
            >
              {copiedCode ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            </button>
          </div>

          {/* Zoom View Switcher Button */}
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "grid" ? "spotlight" : "grid"))}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title={viewMode === "grid" ? "Chuyển sang Tiêu Điểm Người Nói" : "Chuyển sang Dạng Lưới"}
          >
            <LayoutGrid className="size-3.5" />
            <span className="hidden md:inline">{viewMode === "grid" ? "Dạng Lưới" : "Tiêu Điểm"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
            title="Sao chép link mời bạn bè"
          >
            {copiedLink ? (
              <Check className="size-3.5 text-emerald-600" />
            ) : (
              <Share2 className="size-3.5 text-blue-700 dark:text-blue-400" />
            )}
            <span className="hidden sm:inline">{copiedLink ? "Đã copy link" : "Mời bạn"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLeaveModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-black transition-colors cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Rời phòng</span>
          </button>
        </div>
      </div>

      {/* PROMINENT INVITE BANNER (WHEN USER IS ALONE IN ROOM) */}
      {liveParticipants.length === 0 && (
        <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-linear-to-r from-blue-50 via-white to-blue-50 dark:from-slate-900 dark:via-blue-950/40 dark:to-slate-900 p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Share2 className="size-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                Phòng luyện nói đã sẵn sàng! Gửi mã phòng hoặc đường link để mời bạn bè
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Mã phòng: <strong className="font-mono text-blue-700 dark:text-blue-400">{roomCode}</strong> · Bất kỳ ai nhập mã này hoặc bấm vào liên kết đều có thể tham gia trò chuyện ngay.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-all"
            >
              {copiedCode ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5 text-blue-600 dark:text-blue-400" />}
              <span>{copiedCode ? "Đã sao chép mã" : "Sao chép mã"}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              {copiedLink ? <Check className="size-3.5" /> : <LinkIcon className="size-3.5" />}
              <span>{copiedLink ? "Đã sao chép link" : "Sao chép link mời"}</span>
            </button>
          </div>
        </div>
      )}

      {/* 1.5 HOST ADMISSION CONTROL BANNER (FOR PENDING APPLICANTS) */}
      {isCurrentUserHost && pendingJoinRequests.length > 0 && (
        <div className="space-y-2 animate-in slide-in-from-top-3 duration-300">
          {pendingJoinRequests.map((req) => (
            <div
              key={req.requestId}
              className="rounded-2xl border-2 border-amber-400 dark:border-amber-500 bg-amber-50/95 dark:bg-slate-900/95 p-3.5 sm:p-4 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 backdrop-blur-md"
            >
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full overflow-hidden border-2 border-amber-500 shrink-0">
                  <UserAvatar
                    src={req.applicant?.avatarUrl}
                    name={req.applicant?.name || req.applicant?.fullName || req.applicant?.username}
                    fallbackClassName="w-full h-full flex items-center justify-center bg-blue-700 text-white font-black text-sm"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                      {req.applicant?.name || req.applicant?.fullName || req.applicant?.username}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      (@{req.applicant?.username})
                    </span>
                    {req.applicant?.level && (
                      <span className="px-2 py-0.2 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                        {req.applicant.level}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-amber-900 dark:text-amber-300 font-semibold mt-0.5">
                    Đang xin phép vào phòng luyện nói của bạn.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => respondJoinRequest(req.requestId, req.applicantSocketId, false)}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 dark:bg-slate-800 dark:hover:bg-rose-950/60 dark:text-slate-300 dark:hover:text-rose-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                >
                  <X className="size-3.5" />
                  <span>Từ chối</span>
                </button>
                <button
                  type="button"
                  onClick={() => respondJoinRequest(req.requestId, req.applicantSocketId, true)}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="size-3.5" />
                  <span>Cho vào phòng</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. MAIN STAGE (ZOOM GRID / SCREEN SHARE / SPOTLIGHT) & CHAT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT / CENTER: ZOOM VIDEO STAGE */}
        <div className={isChatOpen ? "lg:col-span-8 space-y-4" : "lg:col-span-12 space-y-4"}>
          {/* SCREEN SHARE STAGE (IF ACTIVE) */}
          {isSharingScreen && (
            <div className="rounded-3xl border-2 border-blue-600 bg-slate-950 text-white p-3 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 px-2 text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-bold text-blue-400">
                  <Monitor className="size-4 animate-pulse" />
                  <span>Đang chia sẻ màn hình của bạn</span>
                </span>
                <button
                  type="button"
                  onClick={handleToggleScreenShare}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Dừng chia sẻ
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                <video ref={screenVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
              </div>
            </div>
          )}

          {/* ZOOM CALL STAGE */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-linear-to-b from-slate-900 via-[#101b38] to-slate-950 text-white p-4 sm:p-6 shadow-2xl relative overflow-hidden min-h-[440px]">
            {/* Ambient sound glow */}
            <div className="absolute -top-10 left-1/3 size-64 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4">
              {/* VIDEO TILES CONTAINER */}
              <div
                className={`grid gap-3.5 ${
                  viewMode === "spotlight" && activeSpeaker
                    ? "grid-cols-1"
                    : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3"
                }`}
              >
                {/* 1. LOCAL USER TILE (YOU) */}
                <div
                  className={`relative rounded-2xl border-2 transition-all duration-300 overflow-hidden flex flex-col justify-between bg-slate-900/90 aspect-video sm:aspect-4/3 p-3 ${
                    isMySpeaking
                      ? "border-emerald-400 ring-4 ring-emerald-500/25 shadow-lg shadow-emerald-500/20"
                      : "border-white/15 hover:border-white/30"
                  }`}
                >
                  {/* Real WebCam Video Element */}
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                      isCameraOn ? "opacity-100" : "opacity-0 pointer-events-none"
                    }`}
                  />

                  {/* Top indicators */}
                  <div className="relative z-10 flex items-center justify-between w-full text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-blue-600/80 backdrop-blur-md text-white font-black text-[9px] uppercase">
                        Bạn (YOU)
                      </span>
                      {isCurrentUserHost && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 font-black text-[9px] uppercase flex items-center gap-1 shadow-xs">
                          <Crown className="size-2.5 text-slate-950" />
                          <span>Host</span>
                        </span>
                      )}
                    </div>

                    {isHandRaised && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] animate-bounce flex items-center gap-1">
                        <Hand className="size-2.5" />
                        <span>Giơ tay</span>
                      </span>
                    )}
                  </div>

                  {/* Center Avatar (Displayed when Camera is OFF) */}
                  {!isCameraOn && (
                    <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                      <div
                        className={`size-16 sm:size-20 rounded-full overflow-hidden border-2 transition-all ${
                          isMySpeaking
                            ? "border-emerald-400 ring-4 ring-emerald-500/30 scale-105"
                            : "border-white/20"
                        }`}
                      >
                        <UserAvatar
                          src={currentUserProfile.avatarUrl}
                          name={currentUserProfile.fullName}
                          fallbackClassName="w-full h-full flex items-center justify-center bg-blue-700 text-white font-black text-xl"
                        />
                      </div>

                      {/* Real Speaking Volume Wave Indicator */}
                      {isMySpeaking && (
                        <div className="flex items-center gap-1 mt-2 text-emerald-400 font-bold text-[10px] animate-pulse">
                          <Mic className="size-3" />
                          <span>Đang nói...</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bottom user tag & Mic status */}
                  <div className="relative z-10 flex items-center justify-between w-full pt-2">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[11px] font-bold text-white truncate max-w-[150px]">
                      {currentUserProfile.fullName}
                    </span>

                    <span
                      className={`p-1.5 rounded-full text-white shadow-md ${
                        isMicMuted ? "bg-rose-600" : isMySpeaking ? "bg-emerald-500 animate-ping" : "bg-emerald-600"
                      }`}
                      title={isMicMuted ? "Đã tắt mic" : "Mic đang bật"}
                    >
                      {isMicMuted ? <MicOff className="size-3" /> : <Mic className="size-3" />}
                    </span>
                  </div>
                </div>

                {/* 2. REMOTE PARTICIPANTS TILES */}
                {liveParticipants
                  .filter(
                    (p) =>
                      p.username !== currentUserProfile.username &&
                      (!currentUserProfile.userId || p.id !== currentUserProfile.userId)
                  )
                  .map((p) => (
                    <div
                      key={p.id || p.username}
                      className={`relative rounded-2xl border-2 transition-all duration-300 overflow-hidden flex flex-col justify-between bg-slate-900/90 aspect-video sm:aspect-4/3 p-3 ${
                        p.isSpeaking
                          ? "border-emerald-400 ring-4 ring-emerald-500/25 shadow-lg shadow-emerald-500/20"
                          : "border-white/15 hover:border-white/25"
                      }`}
                    >
                      {/* Top badges */}
                      <div className="relative z-10 flex items-center justify-between w-full text-xs">
                        {p.isHost ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-black text-[9px] uppercase flex items-center gap-1">
                            <Crown className="size-2.5 text-amber-400" />
                            <span>Host</span>
                          </span>
                        ) : (
                          <span />
                        )}

                        {p.hasHandRaised && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] animate-bounce flex items-center gap-1">
                            <Hand className="size-2.5" />
                            <span>Giơ tay</span>
                          </span>
                        )}
                      </div>

                      {/* Center Avatar */}
                      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                        <div
                          className={`size-16 sm:size-20 rounded-full overflow-hidden border-2 transition-all ${
                            p.isSpeaking
                              ? "border-emerald-400 ring-4 ring-emerald-500/30 scale-105"
                              : "border-white/20"
                          }`}
                        >
                          <UserAvatar
                            src={p.avatarUrl}
                            name={p.name}
                            fallbackClassName="w-full h-full flex items-center justify-center bg-blue-800 text-white font-black text-xl"
                          />
                        </div>

                        {p.isSpeaking && (
                          <div className="flex items-center gap-1 mt-2 text-emerald-400 font-bold text-[10px] animate-pulse">
                            <Mic className="size-3" />
                            <span>Đang phát biểu</span>
                          </div>
                        )}
                      </div>

                      {/* Bottom user tag & Mic status */}
                      <div className="relative z-10 flex items-center justify-between w-full pt-2">
                        <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[11px] font-bold text-white truncate max-w-[150px]">
                          {p.name}
                        </span>

                        <span
                          className={`p-1.5 rounded-full text-white shadow-md ${
                            p.isMuted ? "bg-rose-600" : "bg-emerald-600"
                          }`}
                        >
                          {p.isMuted ? <MicOff className="size-3" /> : <Mic className="size-3" />}
                        </span>
                      </div>
                    </div>
                  ))}

                {/* Empty Seats */}
                {Array.from({
                  length: Math.max(0, room.maxParticipants - (liveParticipants.length + 1)),
                }).map((_, idx) => (
                  <button
                    key={`seat-${idx}`}
                    type="button"
                    onClick={handleCopyLink}
                    className="rounded-2xl border-2 border-dashed border-white/15 bg-white/5 hover:bg-white/10 aspect-video sm:aspect-4/3 p-4 flex flex-col items-center justify-center space-y-2 text-slate-400 hover:text-white transition-all cursor-pointer group"
                    title="Bấm để sao chép link mời bạn bè vào chỗ trống này"
                  >
                    <div className="size-10 rounded-full border border-dashed border-white/30 group-hover:border-blue-400 group-hover:scale-110 flex items-center justify-center text-slate-400 group-hover:text-blue-400 font-bold transition-all">
                      +
                    </div>
                    <span className="text-[11px] font-bold text-slate-400 group-hover:text-blue-300">
                      Chỗ trống · Mời bạn
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ICEBREAKER PROMPTS */}
          {room.icebreakers && room.icebreakers.length > 0 && (() => {
            const icebreakerList = room.icebreakers;
            const currentIcebreaker = selectedIcebreaker || icebreakerList[0] || "";
            return (
              <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-black text-xs uppercase tracking-wider">
                    <Lightbulb className="size-4 text-amber-500" />
                    <span>Gợi ý chủ đề thảo luận (Icebreakers)</span>
                  </div>
                  <span className="text-[11px] font-bold text-blue-600/80 dark:text-blue-400/80">
                    {icebreakerList.length} gợi ý
                  </span>
                </div>

                <div className="space-y-2">
                  <Combobox
                    value={currentIcebreaker}
                    onValueChange={(val) => {
                      if (val) setSelectedIcebreaker(val);
                    }}
                  >
                    <div ref={icebreakerAnchor} className="w-full">
                      <ComboboxTrigger className="flex h-11 w-full items-center justify-between rounded-xl border border-blue-200 dark:border-blue-900/60 bg-white dark:bg-slate-900 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none shadow-2xs hover:border-blue-400 transition-colors">
                        <ComboboxValue>
                          {currentIcebreaker}
                        </ComboboxValue>
                      </ComboboxTrigger>
                    </div>
                    <ComboboxContent anchor={icebreakerAnchor} className="min-w-0 w-[--anchor-width] z-50">
                      <ComboboxList>
                        {icebreakerList.map((prompt, idx) => (
                          <ComboboxItem key={idx} value={prompt} className="text-xs py-2 cursor-pointer">
                            <span className="flex items-center justify-center size-4 rounded-full bg-blue-700 text-white text-[9px] font-black shrink-0 mr-2">
                              {idx + 1}
                            </span>
                            <span className="truncate">{prompt}</span>
                          </ComboboxItem>
                        ))}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>

                  {/* Active Highlighted Prompt Card with Copy & Send to Chat */}
                  {currentIcebreaker && (
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-900/60 text-xs text-slate-800 dark:text-slate-200 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="flex items-center justify-center size-5 rounded-full bg-blue-700 text-white text-[10px] font-black shrink-0 mt-0.5">
                          {icebreakerList.indexOf(currentIcebreaker) + 1 || 1}
                        </span>
                        <p className="font-semibold leading-relaxed text-slate-800 dark:text-slate-200">
                          {currentIcebreaker}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            sendChatMessage(`💡 [Chủ đề thảo luận]: ${currentIcebreaker}`);
                            setIsChatOpen(true);
                            addToast("Đã chia sẻ chủ đề vào chat phòng!", "success");
                          }}
                          title="Chia sẻ vào chat"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer transition-colors"
                        >
                          <Send className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(currentIcebreaker);
                            addToast("Đã sao chép câu hỏi gợi ý", "info");
                          }}
                          title="Sao chép câu hỏi"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer transition-colors"
                        >
                          <Copy className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* RIGHT: IN-ROOM REALTIME CHAT (ZOOM CHAT PANEL) */}
        {isChatOpen && (
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-4 h-[560px] flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="size-4 text-blue-700 dark:text-blue-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Trò Chuyện Realtime
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsChatOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer lg:hidden"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* CHAT MESSAGES SCROLL AREA */}
            <div className="space-y-3 overflow-y-auto pr-1 flex-1">
              {liveChatMessages.map((msg) => {
                if (msg.isSystem) {
                  return (
                    <div
                      key={msg.id}
                      className="p-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 text-[11px] text-blue-800 dark:text-blue-300 font-semibold text-center border border-blue-100 dark:border-blue-900"
                    >
                      {msg.content}
                    </div>
                  );
                }

                const isMe = msg.senderUsername === currentUserProfile.username;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2 ${isMe ? "flex-row-reverse" : ""}`}
                  >
                    <div className="size-7 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                      <UserAvatar
                        src={msg.senderAvatar}
                        name={msg.senderName}
                        fallbackClassName="w-full h-full flex items-center justify-center bg-blue-700 text-white font-bold text-[10px]"
                      />
                    </div>

                    <div
                      className={`max-w-[80%] rounded-2xl p-2.5 text-xs space-y-1 ${
                        isMe
                          ? "bg-blue-700 text-white rounded-tr-none"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                        <span className="font-bold">{msg.senderName}</span>
                        <span>{msg.createdAt}</span>
                      </div>
                      <p className="leading-relaxed break-words">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            {/* CHAT INPUT FORM */}
            <form
              onSubmit={handleSendChat}
              className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Gửi tin nhắn trong phòng..."
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white cursor-pointer shrink-0 shadow-md shadow-blue-700/25"
              >
                <Send className="size-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 3. ZOOM-LIKE FLOATING BOTTOM DOCK CONTROLS */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-950/95 text-white rounded-full px-4 sm:px-6 py-2.5 shadow-2xl border border-white/15 backdrop-blur-xl flex items-center gap-2 sm:gap-4">
        {/* 1. MIC MUTE / UNMUTE (ZOOM STYLE) */}
        <button
          type="button"
          onClick={handleToggleMic}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-black text-xs sm:text-sm transition-all cursor-pointer shadow-md ${
            isMicMuted
              ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30"
              : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30"
          }`}
          title={isMicMuted ? "Bật micro" : "Tắt micro"}
        >
          {isMicMuted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          <span>{isMicMuted ? "Bật Mic" : "Tắt Mic"}</span>
        </button>

        {/* 2. CAMERA TOGGLE (ZOOM STYLE) */}
        <button
          type="button"
          onClick={handleToggleCamera}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-black text-xs sm:text-sm transition-all cursor-pointer shadow-md ${
            isCameraOn
              ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30"
              : "bg-slate-800 hover:bg-slate-700 text-slate-300"
          }`}
          title={isCameraOn ? "Tắt Camera" : "Bật Camera"}
        >
          {isCameraOn ? <Camera className="size-4" /> : <CameraOff className="size-4" />}
          <span className="hidden sm:inline">{isCameraOn ? "Tắt Cam" : "Bật Cam"}</span>
        </button>

        {/* 3. SCREEN SHARE TOGGLE */}
        <button
          type="button"
          onClick={handleToggleScreenShare}
          className={`p-2.5 rounded-full transition-all cursor-pointer ${
            isSharingScreen
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
              : "bg-white/10 hover:bg-white/20 text-slate-300"
          }`}
          title={isSharingScreen ? "Dừng chia sẻ màn hình" : "Chia sẻ màn hình"}
        >
          {isSharingScreen ? <MonitorOff className="size-4" /> : <Monitor className="size-4" />}
        </button>

        {/* 4. RAISE HAND TOGGLE */}
        <button
          type="button"
          onClick={handleToggleHand}
          className={`p-2.5 rounded-full transition-all cursor-pointer ${
            isHandRaised
              ? "bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30"
              : "bg-white/10 hover:bg-white/20 text-slate-300"
          }`}
          title="Giơ tay phát biểu"
        >
          <Hand className="size-4" />
        </button>

        {/* 5. REACTIONS POPUP TRIGGER */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowReactionPicker(!showReactionPicker)}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 transition-all cursor-pointer"
            title="Thả biểu cảm cảm xúc"
          >
            <Smile className="size-4 text-amber-300" />
          </button>

          {showReactionPicker && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 p-2 rounded-2xl bg-slate-900 border border-white/20 shadow-2xl flex items-center gap-1.5 animate-in zoom-in-95">
              {["❤️", "👏", "🔥", "👍", "😂", "🎉"].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleSendReaction(emoji)}
                  className="size-8 rounded-xl hover:bg-white/15 flex items-center justify-center text-lg hover:scale-125 transition-transform cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 6. CHAT DRAWER TOGGLE */}
        <button
          type="button"
          onClick={() => setIsChatOpen(!isChatOpen)}
          className={`p-2.5 rounded-full transition-all cursor-pointer ${
            isChatOpen
              ? "bg-blue-700 text-white shadow-md shadow-blue-700/30"
              : "bg-white/10 hover:bg-white/20 text-slate-300"
          }`}
          title="Khung trò chuyện"
        >
          <MessageSquare className="size-4" />
        </button>

        {/* 7. LEAVE CALL BUTTON (RED END CALL) */}
        <button
          type="button"
          onClick={() => setShowLeaveModal(true)}
          className="p-2.5 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white transition-colors cursor-pointer shadow-md shadow-rose-600/30"
          title="Kết thúc / Rời phòng"
        >
          <LogOut className="size-4" />
        </button>
      </div>

      {/* CONFIRM LEAVE MODAL */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-center shadow-2xl animate-in zoom-in-95">
            <div className="size-14 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
              <LogOut className="size-7" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Bạn có chắc muốn rời cuộc gọi này?
            </h3>
            <p className="text-xs text-slate-500">
              Camera và micro của bạn sẽ tự động ngắt kết nối an toàn.
            </p>

            <div className="flex gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLeaveModal(false);
                  onLeaveRoom();
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-600/25 cursor-pointer"
              >
                Rời phòng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
