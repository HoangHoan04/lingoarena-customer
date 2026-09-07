"use client";

import {
  SpeakingActiveRoomsList,
  SpeakingCreateRoomTab,
  SpeakingLiveRoom,
  SpeakingLobbyHeader,
  SpeakingUsernameModal,
  SpeakingWaitingModal,
} from "@/components/speaking";
import { useTopicsQuery } from "@/hooks/queries/useQuestionQueries";
import { mapConversationToSpeakingRoom } from "@/lib/skill-mappers";
import { conversationService } from "@/services/conversation.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { SpeakingLevel, SpeakingRoom, UserSpeakingProfile } from "@/types/speaking-room";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

function cefrFromLevel(level?: SpeakingLevel) {
  if (level === "A1-A2") return "A2";
  if (level === "B1-B2") return "B1";
  if (level === "C1-C2") return "C1";
  return undefined;
}

export default function SpeakingPage() {
  const { addToast } = useToastStore();
  const { isAuthenticated, user } = useAuthStore();
  const { data: topics = [], isLoading: topicsLoading } = useTopicsQuery();
  const [selectedLevel, setSelectedLevel] = useState<SpeakingLevel>("ALL");
  const [selectedTopic, setSelectedTopic] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"rooms" | "create">("rooms");
  const [rooms, setRooms] = useState<SpeakingRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<SpeakingRoom | null>(null);
  const [userProfile, setUserProfile] = useState<UserSpeakingProfile | null>(null);
  const [isUsernameModalOpen, setIsUsernameModalOpen] = useState(false);
  const [waitingRoomTarget, setWaitingRoomTarget] = useState<SpeakingRoom | null>(null);
  const [pendingAction, setPendingAction] = useState<
    | { type: "join"; room: SpeakingRoom }
    | { type: "create"; roomData: Partial<SpeakingRoom> }
    | null
  >(null);

  const selectedTopicName = useMemo(() => {
    if (selectedTopic === "ALL") return undefined;
    return topics.find((item) => item.id === selectedTopic || item.value === selectedTopic)?.name;
  }, [selectedTopic, topics]);

  const loadRooms = async () => {
    setLoading(true);
    try {
      const res = await conversationService.paginationSpeakingRooms(0, 40, {
        topic: selectedTopicName,
      });
      setRooms((res.data || []).map((item) => mapConversationToSpeakingRoom(item, user?.id)));
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("lingoarena_speaking_profile");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (user && user.id && !parsed.userId) {
          parsed.userId = user.id;
          parsed.id = user.id;
        }
        setUserProfile(parsed);
      } else if (user && user.id) {
        const handle = (user.name || user.email?.split("@")[0] || "user")
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        const autoProfile: UserSpeakingProfile = {
          userId: user.id,
          id: user.id,
          username: handle.length >= 3 ? handle : `user_${handle}`,
          fullName: user.fullName || user.name || "Học viên",
          gender: "other",
          dob: "2000-01-01",
          level: "B1",
          avatarUrl: user.avatarUrl || undefined,
        };
        setUserProfile(autoProfile);
        localStorage.setItem("lingoarena_speaking_profile", JSON.stringify(autoProfile));
      }
    } catch {
      // ignore
    }
    loadRooms();
  }, [selectedTopicName, user]);

  // Check URL params for direct room link (e.g. ?room=uuid or ?join=code)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const targetRoomId = params.get("room") || params.get("join");
    if (!targetRoomId || activeRoom) return;

    conversationService
      .getConversation(targetRoomId)
      .then((conv) => {
        if (conv) {
          const mapped = mapConversationToSpeakingRoom(conv, user?.id);
          addToast(`Đã tìm thấy phòng: ${mapped.name}`, "info");
          handleJoinRoom(mapped);
        }
      })
      .catch(() => {
        // ignore if not found
      });
  }, [user?.id]);

  const ensureAuth = () => {
    if (!isAuthenticated) {
      addToast("Đăng nhập để tạo hoặc tham gia phòng nói.", "info");
      return false;
    }
    return true;
  };

  const joinRoom = async (room: SpeakingRoom) => {
    if (!ensureAuth()) return;
    try {
      const joined = await conversationService.joinSpeakingRoom(room.id, room.password);
      setActiveRoom(mapConversationToSpeakingRoom(joined, user?.id));
      addToast(`Đã tham gia phòng "${joined.title || room.name}"`, "success");
    } catch (err: any) {
      addToast(err?.message || "Không tham gia được phòng.", "error");
    }
  };

  const handleJoinRoom = (room: SpeakingRoom) => {
    if (!userProfile) {
      setPendingAction({ type: "join", room });
      setIsUsernameModalOpen(true);
      return;
    }

    // Check if the current user is the Host of this room
    const isHost =
      (user?.id && (room.hostId === user.id || room.hostUserId === user.id)) ||
      (userProfile.userId && (room.hostId === userProfile.userId || room.hostUserId === userProfile.userId)) ||
      room.hostId === userProfile.username ||
      room.hostId === `user-${userProfile.username}` ||
      room.participants?.some(
        (p) =>
          p.isHost &&
          (p.id === user?.id || p.id === userProfile.userId || p.username === userProfile.username),
      );

    if (isHost) {
      // Host enters immediately
      joinRoom(room);
    } else {
      // Non-host: opens Knocking / Waiting Room modal for host approval
      setWaitingRoomTarget(room);
    }
  };

  const createRoom = async (newRoomData: Partial<SpeakingRoom>) => {
    if (!ensureAuth()) return;
    try {
      const created = await conversationService.createSpeakingRoom({
        title: newRoomData.name || "Phòng luyện nói tiếng Anh",
        topic: newRoomData.topic,
        cefrLevel: cefrFromLevel(newRoomData.level as SpeakingLevel),
        maxParticipants: newRoomData.maxParticipants || 4,
        isPrivate: !!newRoomData.isPrivate,
        password: newRoomData.password,
      });
      const mapped = mapConversationToSpeakingRoom(created, user?.id);
      if (user?.id) {
        mapped.hostId = user.id;
        mapped.hostUserId = user.id;
      }
      setRooms((prev) => [mapped, ...prev]);
      setActiveRoom(mapped);
      addToast("Tạo phòng luyện nói thành công! Bạn là Chủ phòng (Host).", "success");
    } catch (err: any) {
      addToast(err?.message || "Không tạo được phòng.", "error");
    }
  };

  const handleCreateRoom = (newRoomData: Partial<SpeakingRoom>) => {
    if (!userProfile) {
      setPendingAction({ type: "create", roomData: newRoomData });
      setIsUsernameModalOpen(true);
      return;
    }
    createRoom(newRoomData);
  };

  const handleSaveProfile = (profile: UserSpeakingProfile) => {
    setUserProfile(profile);
    try {
      localStorage.setItem("lingoarena_speaking_profile", JSON.stringify(profile));
    } catch {
      // ignore
    }
    setIsUsernameModalOpen(false);
    addToast(`Đã thiết lập @${profile.username} thành công!`, "success");
    if (pendingAction?.type === "join") joinRoom(pendingAction.room);
    if (pendingAction?.type === "create") createRoom(pendingAction.roomData);
    setPendingAction(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-5 space-y-5">
      {activeRoom && userProfile ? (
        <SpeakingLiveRoom
          room={activeRoom}
          currentUserProfile={userProfile}
          onLeaveRoom={() => {
            setActiveRoom(null);
            addToast("Đã rời phòng luyện nói", "info");
            loadRooms();
          }}
        />
      ) : (
        <div className="space-y-5">
          <SpeakingLobbyHeader
            selectedLevel={selectedLevel}
            selectedTopic={selectedTopic}
            topics={topics}
            topicsLoading={topicsLoading}
            activeTab={activeTab}
            onSelectLevel={setSelectedLevel}
            onSelectTopic={setSelectedTopic}
            onChangeTab={setActiveTab}
            activeRoomsCount={rooms.length}
          />
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="size-8 animate-spin text-blue-700 dark:text-blue-400" />
            </div>
          ) : activeTab === "rooms" ? (
            <SpeakingActiveRoomsList
              rooms={rooms}
              selectedLevel={selectedLevel}
              selectedTopic={selectedTopicName || "ALL"}
              onJoinRoom={handleJoinRoom}
              onCreateRoomClick={() => setActiveTab("create")}
            />
          ) : (
            <SpeakingCreateRoomTab topics={topics} onCreateRoom={handleCreateRoom} />
          )}
        </div>
      )}
      <SpeakingUsernameModal
        isOpen={isUsernameModalOpen}
        onSaveProfile={handleSaveProfile}
        onClose={() => {
          setIsUsernameModalOpen(false);
          setPendingAction(null);
        }}
      />
      {waitingRoomTarget && userProfile && (
        <SpeakingWaitingModal
          isOpen={Boolean(waitingRoomTarget)}
          room={waitingRoomTarget}
          currentUserProfile={userProfile}
          onApproved={() => {
            const target = waitingRoomTarget;
            setWaitingRoomTarget(null);
            joinRoom(target);
          }}
          onRejected={() => {
            setWaitingRoomTarget(null);
          }}
          onCancel={() => {
            setWaitingRoomTarget(null);
          }}
        />
      )}
    </div>
  );
}
