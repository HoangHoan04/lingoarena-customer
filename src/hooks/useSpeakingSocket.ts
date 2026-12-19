"use client";

import type {
  SpeakingChatMessage,
  SpeakingParticipant,
  UserSpeakingProfile,
} from "@/types/speaking-room";
import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";

export interface JoinRequestApplicant {
  requestId: string;
  applicant: {
    id?: string;
    userId?: string;
    username: string;
    name: string;
    fullName?: string;
    avatarUrl?: string;
    level?: string;
    gender?: string;
  };
  applicantSocketId: string;
  roomId: string;
}

interface UseSpeakingSocketProps {
  roomId: string;
  currentUser: UserSpeakingProfile;
  isHost?: boolean;
  initialParticipants?: SpeakingParticipant[];
  onRemoteReaction?: (reaction: { emoji: string; senderName: string }) => void;
}

export function useSpeakingSocket({
  roomId,
  currentUser,
  isHost = false,
  initialParticipants = [],
  onRemoteReaction,
}: UseSpeakingSocketProps) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [liveParticipants, setLiveParticipants] = useState<SpeakingParticipant[]>(initialParticipants);
  const [liveChatMessages, setLiveChatMessages] = useState<SpeakingChatMessage[]>([]);
  const [pendingJoinRequests, setPendingJoinRequests] = useState<JoinRequestApplicant[]>([]);

  useEffect(() => {
    // Derive socket server URL (port 4300 by default in development)
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4300/api";
    const socketUrl = apiUrl.replace(/\/api\/?$/, "");

    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      auth: {
        token: typeof window !== "undefined" ? localStorage.getItem("token") || "" : "",
      },
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      console.log("[SpeakingSocket] Connected to realtime server with id:", socket.id);

      // Send join event
      socket.emit("joinSpeakingRoom", {
        roomId,
        user: {
          id: currentUser.userId || currentUser.id || `user-${currentUser.username}`,
          name: currentUser.fullName,
          username: currentUser.username,
          avatarUrl: currentUser.avatarUrl || undefined,
          level: currentUser.level,
          gender: currentUser.gender,
          dob: currentUser.dob,
          isHost: Boolean(isHost),
          isMuted: false,
          isCameraOn: false,
          isSpeaking: false,
          hasHandRaised: false,
        },
      });
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      console.log("[SpeakingSocket] Disconnected from realtime server");
    });

    // Received full list of room members from server
    socket.on("speakingRoomMembers", (data: { members: any[] }) => {
      if (data?.members && Array.isArray(data.members)) {
        setLiveParticipants(() => {
          const map = new Map<string, SpeakingParticipant>();
          // Merge incoming remote members, strictly excluding self
          data.members.forEach((m) => {
            if (!m.username) return;
            const isSelf =
              m.username === currentUser.username ||
              (currentUser.userId && (m.id === currentUser.userId || m.userId === currentUser.userId)) ||
              (currentUser.id && m.id === currentUser.id) ||
              m.socketId === socket.id;
            if (isSelf) return;

            map.set(m.username, {
              id: m.id || `user-${m.username}`,
              name: m.name || m.username,
              username: m.username,
              avatarUrl: m.avatarUrl || undefined,
              level: m.level || "B1",
              gender: m.gender || "other",
              dob: m.dob || "",
              isHost: Boolean(m.isHost),
              isMuted: Boolean(m.isMuted),
              isCameraOn: Boolean(m.isCameraOn),
              isSpeaking: Boolean(m.isSpeaking),
              hasHandRaised: Boolean(m.hasHandRaised),
              joinedAt: m.joinedAt || "Vừa tham gia",
            });
          });
          return Array.from(map.values());
        });
      }
    });

    // New member joined the room
    socket.on("userJoinedSpeakingRoom", (data: { participant: any }) => {
      const p = data?.participant;
      if (!p || !p.username) return;

      const isSelf =
        p.username === currentUser.username ||
        (currentUser.userId && (p.id === currentUser.userId || p.userId === currentUser.userId)) ||
        (currentUser.id && p.id === currentUser.id) ||
        p.socketId === socketRef.current?.id;
      if (isSelf) return;

      setLiveParticipants((prev) => {
        if (prev.some((item) => item.username === p.username)) {
          return prev.map((item) => (item.username === p.username ? { ...item, ...p } : item));
        }
        return [
          ...prev,
          {
            id: p.id || `user-${p.username}`,
            name: p.name || p.username,
            username: p.username,
            avatarUrl: p.avatarUrl || undefined,
            level: p.level || "B1",
            gender: p.gender || "other",
            dob: p.dob || "",
            isHost: Boolean(p.isHost),
            isMuted: Boolean(p.isMuted),
            isCameraOn: Boolean(p.isCameraOn),
            isSpeaking: Boolean(p.isSpeaking),
            hasHandRaised: Boolean(p.hasHandRaised),
            joinedAt: "Vừa tham gia",
          },
        ];
      });

      // System notification in chat
      setLiveChatMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          senderId: "system",
          senderName: "Hệ thống",
          content: `${p.name || p.username} đã tham gia phòng.`,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isSystem: true,
        },
      ]);
    });

    // Member left the room
    socket.on("userLeftSpeakingRoom", (data: { socketId: string; userId?: string }) => {
      const targetUser = data?.userId;
      if (!targetUser) return;

      setLiveParticipants((prev) => {
        const leaving = prev.find((p) => p.username === targetUser || p.id === targetUser);
        if (leaving) {
          setLiveChatMessages((chats) => [
            ...chats,
            {
              id: `sys-${Date.now()}`,
              senderId: "system",
              senderName: "Hệ thống",
              content: `${leaving.name} (@${leaving.username}) đã rời phòng.`,
              createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              isSystem: true,
            },
          ]);
        }
        return prev.filter((p) => p.username !== targetUser && p.id !== targetUser);
      });
    });

    // Member toggled mic, camera, speaking or raised hand
    socket.on(
      "userMediaToggled",
      (data: { socketId: string; userId: string; mediaState: Partial<SpeakingParticipant> }) => {
        if (!data?.userId || !data?.mediaState) return;
        setLiveParticipants((prev) =>
          prev.map((p) =>
            p.username === data.userId ? { ...p, ...data.mediaState } : p,
          ),
        );
      },
    );

    // Incoming chat message
    socket.on("newSpeakingChat", (message: SpeakingChatMessage) => {
      if (message) {
        setLiveChatMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
      }
    });

    // Incoming reaction
    socket.on("newSpeakingReaction", (reaction: { emoji: string; senderName: string }) => {
      if (onRemoteReaction && reaction) {
        onRemoteReaction(reaction);
      }
    });

    // Host listens for incoming applicant admission requests
    socket.on("incomingJoinRequest", (data: JoinRequestApplicant) => {
      if (!data?.requestId) return;
      setPendingJoinRequests((prev) => {
        if (prev.some((item) => item.requestId === data.requestId)) return prev;
        return [...prev, data];
      });
    });

    socket.on("joinRequestHandled", (data: { requestId: string }) => {
      if (!data?.requestId) return;
      setPendingJoinRequests((prev) => prev.filter((item) => item.requestId !== data.requestId));
    });

    socket.on("joinRequestCancelled", (data: { requestId: string }) => {
      if (!data?.requestId) return;
      setPendingJoinRequests((prev) => prev.filter((item) => item.requestId !== data.requestId));
    });

    return () => {
      if (socket.connected) {
        socket.emit("leaveSpeakingRoom", { roomId, userId: currentUser.username });
        socket.disconnect();
      }
    };
  }, [roomId, currentUser.username]);

  // Actions
  const broadcastMediaState = useCallback(
    (mediaState: Partial<SpeakingParticipant>) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("toggleSpeakingMedia", {
          roomId,
          userId: currentUser.username,
          mediaState,
        });
      }
    },
    [roomId, currentUser.username],
  );

  const sendChatMessage = useCallback(
    (content: string) => {
      if (!content.trim()) return;

      const newMsg: SpeakingChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        senderId: currentUser.username,
        senderName: currentUser.fullName,
        senderUsername: currentUser.username,
        senderAvatar: currentUser.avatarUrl || undefined,
        content: content.trim(),
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      if (socketRef.current?.connected) {
        socketRef.current.emit("sendSpeakingChat", {
          roomId,
          message: newMsg,
        });
      } else {
        // Fallback local append if socket disconnected
        setLiveChatMessages((prev) => [...prev, newMsg]);
      }
    },
    [roomId, currentUser],
  );

  const sendReaction = useCallback(
    (emoji: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("sendSpeakingReaction", {
          roomId,
          reaction: {
            emoji,
            senderName: currentUser.fullName,
          },
        });
      }
    },
    [roomId, currentUser.fullName],
  );

  const respondJoinRequest = useCallback(
    (requestId: string, applicantSocketId: string, approved: boolean) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("respondJoinRequest", {
          roomId,
          requestId,
          applicantSocketId,
          approved,
        });
      }
      setPendingJoinRequests((prev) => prev.filter((item) => item.requestId !== requestId));
    },
    [roomId],
  );

  return {
    isConnected,
    liveParticipants,
    setLiveParticipants,
    liveChatMessages,
    setLiveChatMessages,
    pendingJoinRequests,
    respondJoinRequest,
    broadcastMediaState,
    sendChatMessage,
    sendReaction,
  };
}
