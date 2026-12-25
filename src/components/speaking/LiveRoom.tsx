"use client";

import { Area, Av, Btn, Field, IconBtn, Loading, Modal, ModalActions, Select, TONE, errorMessage, type Tone } from "@/components/kit";
import { useSpeakingRoom, type Peer } from "@/hooks/useSpeakingRoom";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { conversationService } from "@/services/conversation.service";
import { supportService } from "@/services/support.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import { Flag, Hand, LayoutGrid, Link2, MessageSquare, Mic, MicOff, MonitorUp, PhoneOff, Send, Smile, Square, Video, VideoOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pass, toUser, type Pass } from "./shared";

const TONES: Tone[] = ["violet", "ok", "amber", "plum", "brand", "bad"];
const tile = "bg-white text-[#17203a]";

/** Theo dõi tiếng nói để viền vàng người đang nói. */
function watchVoice(track: MediaStreamTrack, on: (v: boolean) => void) {
  const ctx = new AudioContext();
  const an = ctx.createAnalyser();
  an.fftSize = 256;
  ctx.createMediaStreamSource(new MediaStream([track])).connect(an);
  const buf = new Uint8Array(an.frequencyBinCount);
  let talking = false;
  let last = 0;
  const t = setInterval(() => {
    an.getByteFrequencyData(buf);
    const loud = track.enabled && buf.reduce((a, b) => a + b, 0) / buf.length > 18;
    if (loud) last = Date.now();
    const v = loud || Date.now() - last < 700;
    if (v !== talking) on((talking = v));
  }, 120);
  return () => {
    clearInterval(t);
    void ctx.close();
  };
}

function Media({ stream, video, self }: { stream?: MediaStream; video?: boolean; self?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && stream && el.srcObject !== stream) {
      el.srcObject = stream;
      el.play().catch(() => undefined);
    }
  }, [stream, video]);
  if (!stream) return null;
  return <video ref={ref} autoPlay playsInline muted={self} className={cn("absolute inset-0 size-full object-contain bg-black", !video && "opacity-0 pointer-events-none")} />;
}

function Tile({ p, self, tone, big, onClick }: { p: Pick<Peer, "name" | "avatarUrl" | "stream" | "isCameraOn" | "isSharing" | "isSpeaking" | "isMuted" | "hasHandRaised" | "isHost">; self?: boolean; tone: Tone; big?: boolean; onClick: () => void }) {
  const video = p.isCameraOn || p.isSharing;
  return (
    <button type="button" onClick={onClick} aria-label={`${p.name}${big ? ", đang phóng to" : ""}`} className={cn("relative flex flex-col items-center justify-center rounded-[20px] overflow-hidden min-h-40 sm:min-h-55", tile, p.isSpeaking && "outline-4 outline-gold", big && "sm:min-h-105")}>
      <Media stream={p.stream} video={video} self={self} />
      {!video && <Av name={p.name} src={p.avatarUrl} tone={tone} size={84} />}
      <span className={cn("absolute left-3 bottom-3 flex items-center gap-2 text-[15px] font-semibold max-w-[85%]", video && "bg-white/90 px-2.5 py-1 rounded-full")}>
        {p.isMuted ? <MicOff size={16} aria-label="Đang tắt micro" /> : <Mic size={16} aria-label="Đang bật micro" />}
        <span className="truncate">{p.name + (self ? " (bạn)" : p.isHost ? ", chủ phòng" : "")}</span>
      </span>
      {p.hasHandRaised && (
        <span className={cn("absolute rounded-[12px] top-3 flex items-center justify-center size-10 flex-none rounded-full", TONE.gold)} aria-label="Đang giơ tay">
          <Hand size={20} aria-hidden />
        </span>
      )}
    </button>
  );
}

function Live({ id, info }: { id: string; info: Pass }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const toast = useToastStore((s) => s.addToast);
  const me = toUser(user, info.name);
  const [bubbles, setBubbles] = useState<{ id: number; emoji: string; name: string }[]>([]);
  const r = useSpeakingRoom({
    roomId: id,
    user: me,
    onReaction: ({ emoji, senderName }) => {
      const b = { id: Date.now() + Math.random(), emoji, name: senderName };
      setBubbles((l) => [...l.slice(-5), b]);
      setTimeout(() => setBubbles((l) => l.filter((x) => x !== b)), 2500);
    },
  });
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  const [share, setShare] = useState(false);
  const [hand, setHand] = useState(false);
  const [talking, setTalking] = useState(false);
  const [mine, setMine] = useState<MediaStream>();
  const [focus, setFocus] = useState<string | null>(null);
  const [ask, setAsk] = useState(0);
  const [text, setText] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [emo, setEmo] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [flag, setFlag] = useState(false);
  const [rep, setRep] = useState({ who: "", why: "" });
  const track = useRef<MediaStreamTrack | null>(null);
  const unwatch = useRef<() => void>(undefined);
  const bottom = useRef<HTMLDivElement>(null);
  const seen = useRef(0);
  useEffect(() => () => unwatch.current?.(), []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
    if (chatOpen) seen.current = r.chat.length;
  }, [r.chat.length, chatOpen]);
  const fresh = r.chat.slice(seen.current).filter((c) => !c.isSystem && c.senderUsername !== me.username).length;

  const denied = (what: string) => toast(`Chưa mở được ${what}. Kiểm tra quyền trong cài đặt trình duyệt.`, "warning", 6000);
  const toggleMic = async () => {
    if (!track.current) {
      try {
        const t = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })).getAudioTracks()[0];
        track.current = t;
        r.setTrack("audio", t);
        unwatch.current = watchVoice(t, (v) => {
          setTalking(v);
          r.setMedia({ isSpeaking: v });
        });
      } catch {
        return denied("micro");
      }
    } else track.current.enabled = !mic;
    setMic(!mic);
    r.setMedia({ isMuted: mic });
  };
  const stopVideo = () => {
    r.setTrack("video", null);
    r.setMedia({ isCameraOn: false, isSharing: false });
    setMine(undefined);
    setCam(false);
    setShare(false);
  };
  const video = async (kind: "cam" | "share") => {
    if (kind === "cam" ? cam : share) return stopVideo();
    try {
      const st = kind === "cam" ? await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 } } }) : await navigator.mediaDevices.getDisplayMedia({ video: true });
      const t = st.getVideoTracks()[0];
      t.onended = stopVideo;
      r.setTrack("video", t);
      setMine(st);
      setCam(kind === "cam");
      setShare(kind === "share");
      r.setMedia({ isCameraOn: kind === "cam", isSharing: kind === "share" });
    } catch (e) {
      if (kind === "cam") denied("camera");
      else if ((e as Error).name !== "NotAllowedError") toast("Thiết bị này chưa chia sẻ màn hình được.", "info");
    }
  };
  const leave = async () => {
    if (r.host && !r.peers.length) await conversationService.closeConversation(id).catch(() => undefined);
    router.push("/speaking");
  };
  const self = { name: info.name, avatarUrl: me.avatarUrl, stream: mine, isCameraOn: cam, isSharing: share, isSpeaking: talking && mic, isMuted: !mic, hasHandRaised: hand, isHost: r.host };
  const all = [{ key: "me", p: self, self: true }, ...r.peers.map((p) => ({ key: p.socketId, p, self: false }))];
  const big = all.find((x) => x.key === focus) ?? (focus ? undefined : all.find((x) => x.p.isSharing));
  const qs = info.icebreakers;
  const ctrl = "bg-white text-[#17203a] hover:bg-white/90";
  const on = "bg-gold text-[#17203a] hover:bg-gold";

  const chat = (
    <>
      <div className="flex flex-col gap-3 min-w-0 flex-1 overflow-y-auto" aria-live="polite">
        {!r.chat.length && <p className="text-[15px] text-ink-2">Chưa có tin nhắn nào. Chào mọi người một câu nhé.</p>}
        {r.chat.map((c) =>
          c.isSystem ? (
            <p key={c.id} className="text-sm text-ink-3">
              {c.content}
            </p>
          ) : (
            <div key={c.id} className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-ink-3">{c.senderUsername === me.username ? "Bạn" : c.senderName}</span>
              <p className="text-base leading-[1.5] break-words">{c.content}</p>
            </div>
          ),
        )}
        <div ref={bottom} />
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          r.say(text);
          setText("");
        }}
      >
        <Field label="Tin nhắn" hideLabel wrapClassName="flex-1" placeholder="Nhắn trong phòng" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} autoComplete="off" />
        <IconBtn icon={Send} label="Gửi" size={52} type="submit" disabled={!text.trim() || !r.connected} className="bg-brand text-on-brand" />
      </form>
    </>
  );
  return (
    <div className="flex flex-col min-h-dvh lg:h-dvh bg-night text-on-night">
      <header className="flex items-center flex-wrap gap-3 px-4 sm:px-6 py-3">
        <div className="flex flex-col gap-0.5 min-w-0 flex-1 min-w-0">
          <h1 className="text-[17px] font-bold truncate">{info.title}</h1>
          <span role="status" className="text-sm text-night-2">
            {r.connected ? `Mã ${info.code}, ${all.length} người` : "Đang kết nối lại"}
          </span>
        </div>
        {big && (
          <Btn kind="sec" size={44} icon={LayoutGrid} onClick={() => setFocus(focus ? null : "me-grid")}>
            Lưới
          </Btn>
        )}
        <Btn
          kind="sec"
          size={44}
          icon={Link2}
          onClick={async () => {
            await navigator.clipboard.writeText(`${window.location.origin}/speaking?room=${id}`).catch(() => undefined);
            toast("Đã sao chép link mời.", "success");
          }}
        >
          <span className="hidden sm:inline">Sao chép link mời</span>
          <span className="sm:hidden">Mời</span>
        </Btn>
      </header>
      {r.knocks.map((k) => (
        <div key={k.requestId} role="alert" className={cn("flex items-center flex-wrap justify-between gap-3 p-3.5 rounded-[18px] mx-4 sm:mx-6 mb-3", tile)}>
          <span className="flex items-center gap-2.5 text-base font-semibold">
            <Av name={k.applicant.name} src={k.applicant.avatarUrl} size={36} />
            {k.applicant.name} xin vào phòng
          </span>
          <span className="flex items-center gap-2">
            <Btn kind="sec" size={44} onClick={() => r.answer(k, false)}>
              Từ chối
            </Btn>
            <Btn size={44} onClick={() => r.answer(k, true)}>
              Cho vào
            </Btn>
          </span>
        </div>
      ))}
      <main className="flex items-center items-stretch gap-4 px-4 sm:px-6 min-w-0 flex-1 min-h-0">
        <div className="flex flex-col gap-4 min-w-0 flex-1 min-w-0 lg:overflow-y-auto p-1 -m-1">
          {big && <Tile {...{ p: big.p, self: big.self }} tone={TONES[all.indexOf(big) % 6]} big onClick={() => setFocus(focus ? null : "me-grid")} />}
          <div className={cn("grid gap-3.5 auto-rows-fr", big ? "grid-cols-3 sm:grid-cols-4" : cn("min-w-0 flex-1", all.length === 1 ? "grid-cols-1" : "grid-cols-2", all.length > 4 && "lg:grid-cols-3"))}>
            {all
              .filter((x) => x !== big)
              .map((x) => (
                <Tile key={x.key} p={x.p} self={x.self} tone={TONES[all.indexOf(x) % 6]} onClick={() => setFocus(x.key)} />
              ))}
          </div>
          {qs.length > 0 && (
            <section className="flex items-center flex-wrap justify-between gap-3 p-4.5 rounded-[18px] bg-gold text-[#17203a]">
              <div className="flex flex-col gap-1 min-w-0 flex-1 min-w-50">
                <span className="text-sm font-semibold">Câu hỏi gợi chuyện</span>
                <p className="text-lg font-bold leading-[1.4]">{qs[ask % qs.length]}</p>
              </div>
              <Btn kind="sec" size={44} onClick={() => setAsk(ask + 1)}>
                Câu khác
              </Btn>
            </section>
          )}
        </div>
        <aside className="hidden lg:flex flex-col gap-3.5 p-5 rounded-[20px] bg-surface text-ink w-80 flex-none">
          <h2 className="font-heading tracking-[-0.01em] text-balance text-[19px] font-bold">Trò chuyện</h2>
          {chat}
        </aside>
      </main>
      <div className="fixed bottom-28 right-6 z-40 flex flex-col items-end gap-2 pointer-events-none" aria-live="polite">
        {bubbles.map((b) => (
          <span key={b.id} className={cn("flex items-center gap-2 px-3.5 py-2 rounded-full text-[15px] font-semibold", tile)}>
            <span className="text-[22px]">{b.emoji}</span>
            {b.name}
          </span>
        ))}
      </div>
      <footer className="flex items-center flex-wrap justify-center gap-2 sm:gap-3 p-3.5 sm:p-5">
        <IconBtn icon={mic ? Mic : MicOff} label={mic ? "Tắt micro" : "Bật micro"} aria-pressed={mic} size={52} iconSize={23} className={mic ? on : ctrl} onClick={() => void toggleMic()} />
        <IconBtn icon={cam ? Video : VideoOff} label={cam ? "Tắt camera" : "Bật camera"} aria-pressed={cam} size={52} iconSize={23} className={cam ? on : ctrl} onClick={() => void video("cam")} />
        <IconBtn icon={share ? Square : MonitorUp} label={share ? "Dừng chia sẻ" : "Chia sẻ màn hình"} aria-pressed={share} size={52} iconSize={23} className={cn(share ? on : ctrl, "hidden sm:flex")} onClick={() => void video("share")} />
        <IconBtn
          icon={Hand}
          label={hand ? "Hạ tay" : "Giơ tay"}
          aria-pressed={hand}
          size={52}
          iconSize={23}
          className={hand ? on : ctrl}
          onClick={() => {
            setHand(!hand);
            r.setMedia({ hasHandRaised: !hand });
          }}
        />
        <div className="relative">
          <IconBtn icon={Smile} label="Biểu cảm" aria-expanded={emo} size={52} iconSize={23} className={ctrl} onClick={() => setEmo(!emo)} />
          {emo && (
            <div className={cn("absolute bottom-16 left-1/2 -translate-x-1/2 flex items-center gap-1 p-2 rounded-full", tile)}>
              {["👏", "👍", "❤️", "😂", "🎉", "🤔"].map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`Gửi ${e}`}
                  className="size-11 flex-none text-2xl"
                  onClick={() => {
                    r.emote(e);
                    setEmo(false);
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="relative lg:hidden">
          <IconBtn icon={MessageSquare} label={`Trò chuyện${fresh ? `, ${fresh} tin mới` : ""}`} size={52} iconSize={23} className={ctrl} onClick={() => setChatOpen(true)} />
          {fresh > 0 && !chatOpen && <span className="absolute right-0 top-0 size-3.5 flex-none rounded-full bg-gold" />}
        </span>
        <IconBtn icon={Flag} label="Báo cáo" size={52} iconSize={23} className={ctrl} onClick={() => setFlag(true)} />
        <Btn kind="bad" size={56} icon={PhoneOff} onClick={() => setLeaving(true)}>
          Rời phòng
        </Btn>
      </footer>
      <Modal open={chatOpen} onClose={() => setChatOpen(false)} title="Trò chuyện" sheet>
        <div className="flex flex-col gap-3.5 h-[55dvh]">{chat}</div>
      </Modal>
      <Modal open={leaving} onClose={() => setLeaving(false)} title="Rời phòng?" width={400}>
        <p className="text-base leading-[1.6] text-ink-2">
          Micro và camera sẽ tắt. {r.host && !r.peers.length ? "Bạn là người cuối cùng nên phòng sẽ đóng." : "Bạn có thể vào lại bằng mã phòng."}
        </p>
        <ModalActions>
          <Btn kind="sec" onClick={() => setLeaving(false)}>
            Ở lại
          </Btn>
          <Btn kind="bad" onClick={() => void leave()}>
            Rời phòng
          </Btn>
        </ModalActions>
      </Modal>
      <Modal open={flag} onClose={() => setFlag(false)} title="Báo cáo">
        <p className="text-[15px] leading-[1.55] text-ink-2">Người bị báo cáo không biết ai đã gửi.</p>
        <Select label="Bạn báo cáo ai?" value={rep.who} placeholder="Chọn người" onChange={(e) => setRep({ ...rep, who: e.target.value })} options={[...r.peers.map((p) => ({ value: `${p.name} (${p.id})`, label: p.name })), { value: "Cả phòng", label: "Cả phòng" }]} />
        <Area label="Chuyện gì đã xảy ra?" rows={3} value={rep.why} maxLength={1000} onChange={(e) => setRep({ ...rep, why: e.target.value })} />
        <ModalActions>
          <Btn kind="sec" onClick={() => setFlag(false)}>
            Đóng
          </Btn>
          <Btn
            disabled={!rep.who || rep.why.trim().length < 5}
            onClick={async () => {
              try {
                await supportService.contact({ name: user?.fullName || info.name, email: user?.email ?? "", subject: `Báo cáo trong phòng nói ${info.code}`, message: `Người bị báo cáo: ${rep.who}\nPhòng: ${id}\n\n${rep.why.trim()}` });
                setFlag(false);
                setRep({ who: "", why: "" });
                toast("Đã gửi báo cáo. Cảm ơn bạn.", "success");
              } catch (e) {
                toast(errorMessage(e, "Chưa gửi được báo cáo."), "error");
              }
            }}
          >
            Gửi báo cáo
          </Btn>
        </ModalActions>
      </Modal>
    </div>
  );
}

export function SpeakingRoomView({ id }: { id: string }) {
  const router = useRouter();
  const [info, setInfo] = useState<Pass | null>(null);
  useEffect(() => {
    const p = pass.get(id);
    if (p && useAuthStore.getState().isAuthenticated) setInfo(p);
    else router.replace(`/speaking?room=${id}`);
  }, [id, router]);
  return info ? <Live id={id} info={info} /> : <Loading className="min-h-dvh bg-ground" />;
}
