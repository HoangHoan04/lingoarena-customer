"use client";

import { getSocketUrl } from "@/lib/socketUrl";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type RoomUser = { id: string; username: string; name: string; avatarUrl?: string; level?: string };
export type Peer = RoomUser & {
  socketId: string;
  isHost?: boolean;
  isMuted?: boolean;
  isCameraOn?: boolean;
  isSharing?: boolean;
  isSpeaking?: boolean;
  hasHandRaised?: boolean;
  stream?: MediaStream;
};
export type RoomChat = { id: string; senderName: string; senderUsername?: string; content: string; isSystem?: boolean };
export type Knock = { requestId: string; applicantSocketId: string; applicant: { name: string; avatarUrl?: string; level?: string } };
type Media = Pick<Peer, "isMuted" | "isCameraOn" | "isSharing" | "isSpeaking" | "hasHandRaised">;

/** Máy chủ STUN/TURN đặt bằng NEXT_PUBLIC_ICE_SERVERS (JSON). Mạng chặn UDP cần thêm TURN. */
const ice = (): RTCIceServer[] => {
  try {
    const v = process.env.NEXT_PUBLIC_ICE_SERVERS;
    if (v) return JSON.parse(v);
  } catch {
    /* cấu hình sai thì dùng mặc định */
  }
  return [{ urls: "stun:stun.l.google.com:19302" }];
};

type Link = { pc: RTCPeerConnection; polite: boolean; making: boolean; ignore: boolean; pending: RTCIceCandidateInit[] };
type Signal = { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };

/** Phòng nói: danh sách người, trò chuyện, xin vào, và tiếng, hình truyền thẳng giữa các máy (WebRTC). */
export function useSpeakingRoom({ roomId, user, onReaction }: { roomId: string; user: RoomUser; onReaction?: (r: { emoji: string; senderName: string }) => void }) {
  const sock = useRef<Socket | null>(null);
  const links = useRef(new Map<string, Link>());
  const local = useRef(new MediaStream());
  const media = useRef<Media>({ isMuted: true });
  const react = useRef(onReaction);
  react.current = onReaction;
  const me = useRef(user);
  me.current = user;
  const [connected, setConnected] = useState(false);
  const [host, setHost] = useState(false);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [chat, setChat] = useState<RoomChat[]>([]);
  const [knocks, setKnocks] = useState<Knock[]>([]);

  const patch = (id: string, p: Partial<Peer>) => setPeers((l) => l.map((x) => (x.socketId === id ? { ...x, ...p } : x)));
  const system = (content: string) => setChat((c) => [...c, { id: `sys-${Date.now()}-${c.length}`, senderName: "", content, isSystem: true }]);

  useEffect(() => {
    const s = io(getSocketUrl(), { transports: ["websocket", "polling"], auth: { token: localStorage.getItem("token") || "" }, reconnectionDelay: 1000 });
    sock.current = s;
    const map = links.current;
    const signal = (to: string, sig: Signal) => s.emit("speakingSignal", { roomId, toSocketId: to, signal: sig });

    const link = (id: string): Link => {
      const had = map.get(id);
      if (had) return had;
      const pc = new RTCPeerConnection({ iceServers: ice() });
      const l: Link = { pc, polite: (s.id ?? "") > id, making: false, ignore: false, pending: [] };
      map.set(id, l);
      pc.onicecandidate = (e) => e.candidate && signal(id, { candidate: e.candidate.toJSON() });
      pc.ontrack = (e) => patch(id, { stream: new MediaStream(e.streams[0]?.getTracks() ?? [e.track]) });
      pc.onnegotiationneeded = async () => {
        try {
          l.making = true;
          await pc.setLocalDescription();
          signal(id, { description: pc.localDescription!.toJSON() });
        } catch {
          /* lượt sau sẽ thương lượng lại */
        } finally {
          l.making = false;
        }
      };
      pc.onconnectionstatechange = () => pc.connectionState === "failed" && pc.restartIce();
      const tracks = local.current.getTracks();
      if (tracks.length) tracks.forEach((t) => pc.addTrack(t, local.current));
      else pc.addTransceiver("audio", { direction: "recvonly" });
      return l;
    };
    const drop = (id: string) => {
      map.get(id)?.pc.close();
      map.delete(id);
    };

    s.on("connect", () => {
      setConnected(true);
      s.emit("joinSpeakingRoom", { roomId, user: { ...me.current, isCameraOn: false, isSpeaking: false, hasHandRaised: false, ...media.current } });
    });
    s.on("disconnect", () => {
      setConnected(false);
      [...map.keys()].forEach(drop);
      setPeers([]);
    });
    s.on("speakingRoomMembers", ({ members }: { members: Peer[] }) => {
      setHost(!!members.find((m) => m.socketId === s.id)?.isHost);
      const others = members.filter((m) => m.socketId && m.socketId !== s.id);
      setPeers(others.map((m) => ({ ...m, name: m.name || m.username })));
      others.forEach((m) => link(m.socketId));
    });
    s.on("userJoinedSpeakingRoom", ({ participant: p }: { participant: Peer }) => {
      if (!p?.socketId || p.socketId === s.id) return;
      setPeers((l) => [...l.filter((x) => x.socketId !== p.socketId), { ...p, name: p.name || p.username }]);
      system(`${p.name || p.username} đã vào phòng.`);
    });
    s.on("userLeftSpeakingRoom", ({ socketId }: { socketId: string }) => {
      drop(socketId);
      setPeers((l) => {
        const x = l.find((p) => p.socketId === socketId);
        if (x) queueMicrotask(() => system(`${x.name} đã rời phòng.`));
        return l.filter((p) => p.socketId !== socketId);
      });
    });
    s.on("userMediaToggled", ({ socketId, mediaState }: { socketId: string; mediaState: Media }) => patch(socketId, mediaState));
    s.on("newSpeakingChat", (m: RoomChat) => setChat((c) => (c.some((x) => x.id === m.id) ? c : [...c, m])));
    s.on("newSpeakingReaction", (r: { emoji: string; senderName: string }) => react.current?.(r));
    s.on("incomingJoinRequest", (k: Knock) => setKnocks((l) => (l.some((x) => x.requestId === k.requestId) ? l : [...l, k])));
    const gone = ({ requestId }: { requestId: string }) => setKnocks((l) => l.filter((x) => x.requestId !== requestId));
    s.on("joinRequestHandled", gone);
    s.on("joinRequestCancelled", gone);
    s.on("speakingSignal", async ({ fromSocketId: id, signal: sig }: { fromSocketId: string; signal: Signal }) => {
      const l = link(id);
      const { pc } = l;
      try {
        if (sig.description) {
          const clash = sig.description.type === "offer" && (l.making || pc.signalingState !== "stable");
          l.ignore = !l.polite && clash;
          if (l.ignore) return;
          await pc.setRemoteDescription(sig.description);
          for (const c of l.pending.splice(0)) await pc.addIceCandidate(c);
          if (sig.description.type === "offer") {
            await pc.setLocalDescription();
            signal(id, { description: pc.localDescription!.toJSON() });
          }
        } else if (sig.candidate) {
          if (!pc.remoteDescription) l.pending.push(sig.candidate);
          else await pc.addIceCandidate(sig.candidate);
        }
      } catch (e) {
        if (!l.ignore) console.warn("Kết nối phòng nói", e);
      }
    });
    return () => {
      if (s.connected) s.emit("leaveSpeakingRoom", { roomId, userId: me.current.username });
      s.disconnect();
      [...map.keys()].forEach(drop);
      local.current.getTracks().forEach((t) => t.stop());
      local.current = new MediaStream();
    };
  }, [roomId]);

  /** Thay đường tiếng hoặc hình đang gửi. `null` là ngừng gửi. */
  const setTrack = useCallback((kind: "audio" | "video", track: MediaStreamTrack | null) => {
    const st = local.current;
    st.getTracks()
      .filter((t) => t.kind === kind)
      .forEach((t) => {
        st.removeTrack(t);
        t.stop();
      });
    if (track) st.addTrack(track);
    links.current.forEach(({ pc }) => {
      const sender = pc.getSenders().find((x) => x.track?.kind === kind);
      if (sender && track) void sender.replaceTrack(track);
      else if (sender) pc.removeTrack(sender);
      else if (track) pc.addTrack(track, st);
    });
  }, []);

  const setMedia = useCallback(
    (m: Media) => {
      media.current = { ...media.current, ...m };
      sock.current?.emit("toggleSpeakingMedia", { roomId, userId: me.current.username, mediaState: m });
    },
    [roomId],
  );
  const say = (content: string) => {
    const text = content.trim();
    if (text) sock.current?.emit("sendSpeakingChat", { roomId, message: { id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, senderName: user.name, senderUsername: user.username, content: text.slice(0, 1000) } satisfies RoomChat });
  };
  const emote = (emoji: string) => sock.current?.emit("sendSpeakingReaction", { roomId, reaction: { emoji, senderName: user.name } });
  const answer = (k: Knock, approved: boolean) => {
    sock.current?.emit("respondJoinRequest", { roomId, requestId: k.requestId, applicantSocketId: k.applicantSocketId, approved });
    setKnocks((l) => l.filter((x) => x.requestId !== k.requestId));
  };
  return { connected, host, peers, chat, knocks, setTrack, setMedia, say, emote, answer, socketId: sock.current?.id };
}

export type KnockState = "connecting" | "waiting" | "approved" | "rejected";
/** Xin chủ phòng cho vào. */
export function useKnock(roomId: string | null, user: RoomUser, onApproved: () => void) {
  const [state, setState] = useState<KnockState>("connecting");
  const [reason, setReason] = useState("");
  const done = useRef(onApproved);
  done.current = onApproved;
  const u = useRef(user);
  u.current = user;
  useEffect(() => {
    if (!roomId) return;
    setState("connecting");
    let req = "";
    const s = io(getSocketUrl(), { transports: ["websocket", "polling"], auth: { token: localStorage.getItem("token") || "" }, reconnectionAttempts: 4 });
    s.on("connect", () => s.emit("requestJoinSpeakingRoom", { roomId, user: u.current }));
    s.on("waitingForHostApproval", (d: { requestId: string }) => {
      req = d.requestId;
      setState("waiting");
    });
    s.on("joinRequestApproved", () => {
      req = "";
      setState("approved");
      done.current();
    });
    s.on("joinRequestRejected", (d: { reason?: string }) => {
      req = "";
      setState("rejected");
      setReason(d?.reason ?? "");
    });
    s.on("connect_error", () => {
      setState("rejected");
      setReason("Chưa kết nối được tới phòng. Kiểm tra mạng rồi thử lại.");
    });
    return () => {
      if (req) s.emit("cancelJoinRequest", { requestId: req, roomId });
      setTimeout(() => s.disconnect(), 200);
    };
  }, [roomId]);
  return { state, reason };
}
