"use client";

import { Av, Btn, ErrorState, Field, IconBtn, Loading, Mixed, Modal, Wave } from "@/components/kit";
import { clock } from "@/hooks/useCountdown";
import { useRouter } from "@/i18n/routing";
import { canListen, listenOnce } from "@/lib/listen";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { Box, Captions, CaptionsOff, ChevronDown, Lightbulb, Mic, MicOff, PhoneOff, Send } from "lucide-react";
import Person, { type PersonHandle } from "@/components/persona/Person";
import { useEffect, useRef, useState } from "react";
import { personaTone } from "./Ai";
import { faceOf, lookOf, promptsOf, useTalk, voiceOf } from "./session";

const KEY = "la-call-3d";
/** Mặc định hiện hình 3D, trừ khi người học đã tắt hoặc máy đang bật tiết kiệm dữ liệu. */
const want3d = () => {
  const saved = localStorage.getItem(KEY);
  if (saved) return saved === "1";
  return !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
};
type Phase = "speaking" | "listening" | "thinking" | "idle";
const SAY: Record<Phase, string> = { speaking: "Đang nói", listening: "Đang nghe bạn nói", thinking: "Đang nghĩ", idle: "Chạm micro để nói" };
const white = "bg-white text-[#17203a]";

export function AiCall({ id }: { id: string }) {
  const router = useRouter();
  const t = useTalk(id);
  const [phase, setPhase] = useState<Phase>("idle");
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [sub, setSub] = useState(true);
  const [d3, setD3] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const person = useRef<PersonHandle>(null);
  const [help, setHelp] = useState(false);
  const [sec, setSec] = useState(0);
  const off = useRef<(() => void) | null>(null);
  const live = useRef(true);
  const mute = useRef(false);
  const quiet = useRef(0);
  const ready = !!t.q.data;
  const zh = t.lang === "zh-Hans";
  const sendRef = useRef(t.send);
  sendRef.current = t.send;

  const listen = () => {
    off.current?.();
    if (!live.current || mute.current) return setPhase("idle");
    if (!canListen()) {
      setTyping(true);
      return setPhase("idle");
    }
    setPhase("listening");
    setDraft("");
    off.current = listenOnce(zh ? "zh-CN" : "en-US", {
      partial: setDraft,
      end: (text, err) => {
        if (!live.current) return;
        if (text) {
          quiet.current = 0;
          return void talk(text);
        }
        if (err === "not-allowed" || err === "service-not-allowed" || err === "unsupported" || err === "network") {
          setTyping(true);
          return setPhase("idle");
        }
        // Im lặng ba lượt liền thì thôi nghe, để người học tự bấm lại
        if (++quiet.current < 3) listen();
        else setPhase("idle");
      },
    });
  };
  const say = (text: string) => {
    setPhase("speaking");
    const voice = voiceOf(t.persona);
    speak(text, t.lang, {
      ...voice,
      onStart: () => person.current?.speak(text, voice.rate),
      onWord: (at) => person.current?.word(at),
      onEnd: () => live.current && listen(),
    });
  };
  const talk = async (text: string) => {
    off.current?.();
    setPhase("thinking");
    try {
      const r = await sendRef.current(text);
      if (!live.current) return;
      setDraft("");
      if (r) say(r.content);
      else setPhase("idle");
    } catch {
      setPhase("idle");
    }
  };

  useEffect(() => {
    live.current = true;
    setD3(want3d());
    return () => {
      live.current = false;
      off.current?.();
      stopSpeaking();
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const last = t.lines.at(-1);
    if (last && !last.mine) say(last.text);
    else listen();
    const c = setInterval(() => setSec((v) => v + 1), 1000);
    return () => clearInterval(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!t.q.data) return <div className="flex flex-col justify-center min-h-dvh bg-ground">{t.q.isError ? <ErrorState error={t.q.error} onRetry={() => t.q.refetch()} title="Chưa mở được cuộc gọi" /> : <Loading />}</div>;
  const last = [...t.lines].reverse().find((l) => !l.mine);
  const prompts = promptsOf(t.persona);
  const hang = async () => {
    live.current = false;
    off.current?.();
    stopSpeaking();
    await t.end();
    router.push(`/ai-conversation/${id}/summary`);
  };
  const toggle3d = () => {
    localStorage.setItem(KEY, d3 ? "0" : "1");
    setNo3d(false);
    setD3(!d3);
  };
  const face = <Av name={t.persona?.name} src={faceOf(t.persona)} tone={personaTone(t.persona, 1)} size={132} />;
  const show3d = d3 && !no3d;
  return (
    <div className="flex flex-col min-h-dvh bg-night text-on-night">
      <header className="flex items-center justify-between p-4">
        <IconBtn icon={ChevronDown} label="Về nhắn tin" href={`/ai-conversation/${id}`} className="text-on-night hover:bg-white/10" />
        <span role="timer" className="text-base font-semibold tabular-nums">
          {clock(sec)}
        </span>
        <div className="flex items-center">
          <IconBtn icon={Box} label={d3 ? "Tắt hình 3D" : "Bật hình 3D"} aria-pressed={d3} onClick={toggle3d} className={cn("text-on-night hover:bg-white/10", d3 && "bg-white/15")} />
          <IconBtn icon={sub ? Captions : CaptionsOff} label={sub ? "Tắt phụ đề" : "Bật phụ đề"} aria-pressed={sub} onClick={() => setSub(!sub)} className="text-on-night hover:bg-white/10" />
        </div>
      </header>
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 px-5 w-full mx-auto max-w-[560px]">
        {show3d ? (
          <Person ref={person} look={lookOf(t.persona)} state={phase} label={t.persona?.name ?? "Nhân vật AI"} onFail={() => setNo3d(true)} className="w-full flex-1 min-h-[260px] max-h-[460px] rounded-[28px] bg-white/5">
            {face}
            <span role="status" className="text-[15px] text-night-2">
              Đang tải hình 3D
            </span>
          </Person>
        ) : (
          face
        )}
        {d3 && no3d && <p className="text-[15px] text-night-2">Máy này chưa hiện được hình 3D.</p>}
        <div className="flex flex-col gap-1.5">
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-bold">{t.persona?.name}</h1>
          <span role="status" className="text-base text-night-2">
            {muted ? "Micro đang tắt" : SAY[phase]}
          </span>
        </div>
        {!show3d && (
          <div className="flex items-center w-full px-5" aria-hidden>
            <Wave bars={34} tone="gold" h={64} done={phase === "speaking" || phase === "listening" ? 0.6 : 0} />
          </div>
        )}
        {sub && last && (
          <div className={cn("flex flex-col gap-2 p-4.5 rounded-[20px] w-full text-left", white)}>
            <p className="text-[17px] leading-[1.55]">
              <Mixed>{last.text}</Mixed>
            </p>
            {last.vi && <p className="text-[15px] leading-[1.55] opacity-75">{last.vi}</p>}
          </div>
        )}
        {draft && !typing && <p className="text-base text-night-2">Bạn: {draft}</p>}
        {typing && (
          <form
            className="flex items-center gap-2.5 w-full"
            onSubmit={(e) => {
              e.preventDefault();
              const v = draft.trim();
              if (!v) return;
              setDraft("");
              void talk(v);
            }}
          >
            <Field label="Câu của bạn" hideLabel wrapClassName="flex-1" placeholder="Micro chưa dùng được, bạn gõ ở đây" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <IconBtn icon={Send} label="Gửi" size={52} type="submit" disabled={!draft.trim() || t.busy} className="bg-gold text-[#17203a]" />
          </form>
        )}
      </main>
      <footer className="flex items-center justify-center gap-5.5 p-6 pb-9">
        <IconBtn
          icon={muted || phase === "idle" ? MicOff : Mic}
          label={muted ? "Bật micro" : phase === "idle" ? "Nói tiếp" : "Tắt micro"}
          size={64}
          iconSize={26}
          className={white}
          onClick={() => {
            quiet.current = 0;
            setTyping(false);
            if (!muted && phase === "idle") return listen();
            mute.current = !muted;
            setMuted(!muted);
            if (muted) listen();
            else {
              off.current?.();
              if (phase === "listening") setPhase("idle");
            }
          }}
        />
        <IconBtn icon={PhoneOff} label="Kết thúc" size={64} iconSize={30} className="bg-bad text-white hover:bg-bad" onClick={() => void hang()} />
        <IconBtn icon={Lightbulb} label="Gợi ý câu" size={64} iconSize={26} className={white} onClick={() => setHelp(true)} />
      </footer>
      <Modal open={help} onClose={() => setHelp(false)} title="Gợi ý câu" sheet>
        {prompts.length ? (
          prompts.map((p) => (
            <button
              key={p.text}
              type="button"
              onClick={() => {
                setHelp(false);
                stopSpeaking();
                void talk(p.text);
              }}
              className="flex flex-col gap-0.5 text-left p-3.5 rounded-[14px] bg-ground hover:bg-brand-soft"
            >
              <b className="text-base">
                <Mixed>{p.text}</Mixed>
              </b>
              {p.vi && <span className="text-[15px] text-ink-2">{p.vi}</span>}
            </button>
          ))
        ) : (
          <p className="text-base text-ink-2">Nhân vật này chưa có câu gợi ý.</p>
        )}
        <Btn kind="sec" block onClick={() => setHelp(false)}>
          Đóng
        </Btn>
      </Modal>
    </div>
  );
}
