"use client";

import UserAvatar from "@/components/common/UserAvatar";
import { useToastStore } from "@/stores/useToastStore";
import type { SpeakingRoom } from "@/types/speaking-room";
import {
  Flame,
  Globe2,
  KeyRound,
  Lock,
  Mic,
  PlusCircle,
  Radio,
  Search,
  Sparkles,
  Sprout,
  Users,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

interface SpeakingActiveRoomsListProps {
  rooms: SpeakingRoom[];
  selectedLevel: string;
  selectedTopic: string;
  onJoinRoom: (room: SpeakingRoom) => void;
  onCreateRoomClick: () => void;
}

export function SpeakingActiveRoomsList({
  rooms,
  selectedLevel,
  selectedTopic,
  onJoinRoom,
  onCreateRoomClick,
}: SpeakingActiveRoomsListProps) {
  const { addToast } = useToastStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Private room password modal
  const [passwordRoom, setPasswordRoom] = useState<SpeakingRoom | null>(null);
  const [enteredPassword, setEnteredPassword] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      // Filter level
      if (selectedLevel !== "ALL" && r.level !== selectedLevel && r.level !== "ALL") {
        return false;
      }
      // Filter topic
      if (selectedTopic !== "ALL" && r.topic !== selectedTopic) {
        return false;
      }
      // Filter availability
      if (onlyAvailable && r.participants.length >= r.maxParticipants) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = r.name.toLowerCase().includes(q);
        const matchesTopic = r.topic.toLowerCase().includes(q);
        const matchesTag = r.tags.some((t) => t.toLowerCase().includes(q));
        const matchesCode =
          (r.roomCode && r.roomCode.toLowerCase().includes(q)) ||
          r.id.toLowerCase().includes(q);
        if (!matchesName && !matchesTopic && !matchesTag && !matchesCode) return false;
      }
      return true;
    });
  }, [rooms, selectedLevel, selectedTopic, onlyAvailable, searchQuery]);

  const handleRoomClick = (room: SpeakingRoom) => {
    if (room.participants.length >= room.maxParticipants) {
      addToast("Phòng này hiện đã đủ người. Bạn có thể chọn phòng khác hoặc tạo phòng mới.", "info");
      return;
    }

    if (room.isPrivate) {
      setPasswordRoom(room);
      setEnteredPassword("");
      return;
    }

    onJoinRoom(room);
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim();
    if (!code) {
      addToast("Vui lòng nhập mã phòng hoặc liên kết mời.", "error");
      return;
    }

    let extracted = code;
    try {
      if (code.includes("room=") || code.includes("join=")) {
        const url = new URL(code.startsWith("http") ? code : `http://dummy.com/${code}`);
        extracted = url.searchParams.get("room") || url.searchParams.get("join") || code;
      }
    } catch {
      // ignore
    }

    const found = rooms.find(
      (r) =>
        r.id.toLowerCase() === extracted.toLowerCase() ||
        (r.roomCode && r.roomCode.toLowerCase() === extracted.toLowerCase()) ||
        r.id.toLowerCase().startsWith(extracted.toLowerCase())
    );

    if (found) {
      setJoinCodeInput("");
      handleRoomClick(found);
    } else {
      addToast(`Không tìm thấy phòng với mã "${code}". Vui lòng kiểm tra lại.`, "error");
    }
  };

  const handleVerifyPassword = () => {
    if (!passwordRoom) return;

    if (passwordRoom.password && enteredPassword !== passwordRoom.password) {
      addToast("Mật khẩu phòng không chính xác!", "error");
      return;
    }

    const target = passwordRoom;
    setPasswordRoom(null);
    onJoinRoom(target);
  };

  const getLevelBadge = (level: string) => {
    switch (level) {
      case "A1-A2":
        return {
          label: "A1 - A2",
          badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
          dot: "bg-emerald-500",
        };
      case "B1-B2":
        return {
          label: "B1 - B2",
          badge: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20",
          dot: "bg-sky-500",
        };
      case "C1-C2":
        return {
          label: "C1 - C2",
          badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
          dot: "bg-rose-500",
        };
      default:
        return {
          label: "Mọi cấp độ",
          badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/20",
          dot: "bg-blue-600",
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. SEARCH & QUICK FILTER TOOLBAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md flex items-center">
          <Search className="absolute left-3.5 size-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên phòng, mã phòng, chủ đề..."
            className="w-full h-10 pl-9.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Quick Join by Code Form */}
        <form onSubmit={handleJoinByCode} className="flex items-center gap-1.5 flex-1 max-w-xs">
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="Nhập mã phòng (VD: 8 ký tự)..."
            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
          />
          <button
            type="submit"
            className="h-10 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-black shrink-0 transition-colors cursor-pointer shadow-xs"
          >
            Vào
          </button>
        </form>

        <div className="flex items-center gap-4 justify-between md:justify-end">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="size-4 rounded text-blue-700 focus:ring-blue-600 cursor-pointer accent-blue-700"
            />
            <span>Còn chỗ</span>
          </label>

          <span className="text-xs font-mono font-bold text-slate-400">
            {filteredRooms.length} phòng
          </span>
        </div>
      </div>

      {/* 2. DISCORD STAGE / CLUBHOUSE STYLE ROOMS GRID */}
      {filteredRooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map((room) => {
            const isFull = room.participants.length >= room.maxParticipants;
            const speakingMember = room.participants.find((p) => p.isSpeaking);
            const levelInfo = getLevelBadge(room.level);

            return (
              <div
                key={room.id}
                onClick={() => handleRoomClick(room)}
                className={`group relative rounded-3xl border-2 transition-all duration-200 p-5 flex flex-col justify-between space-y-4 cursor-pointer overflow-hidden ${
                  isFull
                    ? "border-slate-200/60 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/40 opacity-75 hover:opacity-90"
                    : "border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 hover:border-blue-600/70 hover:shadow-xl hover:-translate-y-0.5"
                }`}
              >
                <div className="space-y-3">
                  {/* TOP ROW: LEVEL BADGE, LIVE EQ ANIMATION & CAPACITY */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10.5px] font-black uppercase ${levelInfo.badge}`}
                      >
                        <span className={`size-1.5 rounded-full ${levelInfo.dot}`} />
                        <span>{levelInfo.label}</span>
                      </span>

                      {room.isPrivate ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                          <Lock className="size-2.5" />
                          <span>Riêng tư</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                          {/* Animated Equalizer Wave Bars */}
                          <span className="flex items-end gap-0.5 h-2.5">
                            <span className="w-0.5 bg-emerald-500 rounded-full h-1.5 animate-pulse" />
                            <span className="w-0.5 bg-emerald-500 rounded-full h-2.5 animate-bounce" />
                            <span className="w-0.5 bg-emerald-500 rounded-full h-1 animate-pulse" />
                          </span>
                          <span>Voice Live</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200/60 dark:border-slate-700/60">
                        #{room.roomCode || room.id.slice(0, 8).toUpperCase()}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-mono font-bold text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-lg">
                        <Users className="size-3 text-blue-600 dark:text-blue-400" />
                        <span>
                          <strong className="text-blue-700 dark:text-blue-300 font-black">
                            {room.participants.length}
                          </strong>
                          /{room.maxParticipants}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ROOM NAME & TOPIC */}
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors leading-snug">
                      {room.name}
                    </h3>
                    <div className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                      <span>Chủ đề:</span>
                      <span className="text-slate-800 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px]">
                        {room.topic}
                      </span>
                    </div>
                  </div>

                  {/* STAGE PARTICIPANTS AVATAR TRAY */}
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200/70 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-400">Diễn giả & Người nghe:</span>
                      {speakingMember ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 animate-pulse text-[10.5px]">
                          <Mic className="size-3" />
                          <span>{speakingMember.name.split(" ")[0]} đang phát biểu</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Đang sẵn sàng</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto py-1">
                      {room.participants.map((p) => (
                        <div
                          key={p.id}
                          className="relative group/user shrink-0"
                          title={`${p.name} (@${p.username}) - ${p.level}${
                            p.isHost ? " (Chủ phòng)" : ""
                          }`}
                        >
                          <div
                            className={`size-10 rounded-full overflow-hidden border-2 transition-all ${
                              p.isSpeaking
                                ? "border-emerald-500 ring-4 ring-emerald-500/20 scale-105"
                                : p.isHost
                                ? "border-blue-700"
                                : "border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            <UserAvatar
                              src={p.avatarUrl}
                              name={p.name}
                              fallbackClassName="w-full h-full flex items-center justify-center bg-blue-800 text-white font-bold text-xs"
                            />
                          </div>

                          {/* Speaking Ring Halo Indicator */}
                          {p.isSpeaking && (
                            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 animate-ping" />
                          )}

                          {p.isMuted && (
                            <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-slate-900 text-slate-400 flex items-center justify-center text-[8px] border border-slate-700">
                              ✕
                            </span>
                          )}
                        </div>
                      ))}

                      {/* Empty Seat Placeholders */}
                      {Array.from({
                        length: Math.max(0, room.maxParticipants - room.participants.length),
                      }).map((_, idx) => (
                        <div
                          key={`empty-${idx}`}
                          className="size-10 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 text-xs shrink-0"
                          title="Chỗ trống"
                        >
                          +
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TAGS */}
                  {room.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {room.tags.slice(0, 3).map((t, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-medium"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* JOIN ACTION FOOTER */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isFull}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isFull
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                        : "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 group-hover:bg-blue-700 group-hover:text-white shadow-xs group-hover:shadow-md group-hover:shadow-blue-700/25"
                    }`}
                  >
                    {isFull ? (
                      <span>Phòng Đã Đầy</span>
                    ) : (
                      <>
                        <Radio className="size-3.5" />
                        <span>Tham Gia Ngay</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 3. ELEGANT EMPTY STATE */
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 p-10 text-center space-y-4 max-w-lg mx-auto">
          <div className="size-16 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center mx-auto shadow-sm">
            <Mic className="size-8" />
          </div>

          <div className="space-y-1">
            <h4 className="text-base font-black text-slate-800 dark:text-slate-200">
              Không tìm thấy phòng phù hợp
            </h4>
            <p className="text-xs text-slate-500">
              Chưa có phòng nào đang mở khớp với bộ lọc tìm kiếm của bạn. Hãy tạo một phòng mới để bắt đầu thảo luận ngay!
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateRoomClick}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-md shadow-blue-700/25 cursor-pointer transition-transform hover:scale-102"
          >
            <PlusCircle className="size-4" />
            <span>Tạo Phòng Nói Đầu Tiên</span>
          </button>
        </div>
      )}

      {/* 4. PRIVATE ROOM PASSWORD MODAL */}
      {passwordRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Lock className="size-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    Phòng Riêng Tư
                  </h4>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{passwordRoom.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordRoom(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Nhập mật khẩu phòng:
              </label>
              <input
                type="password"
                autoFocus
                value={enteredPassword}
                onChange={(e) => setEnteredPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleVerifyPassword()}
                placeholder="Mật khẩu..."
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPasswordRoom(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleVerifyPassword}
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black cursor-pointer shadow-md shadow-blue-700/25"
              >
                Tham Gia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
