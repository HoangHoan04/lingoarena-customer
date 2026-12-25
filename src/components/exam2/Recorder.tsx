"use client";

import { Btn, IconBtn, Wave, errorMessage, type BarTone } from "@/components/kit";
import { useVoiceConsent } from "@/components/exercise/views-voice";
import { clock } from "@/hooks/useCountdown";
import { micError, startRecording, type Recorder as Rec, type Recording } from "@/lib/exercise/recorder";
import { hasHan } from "@/lib/lang";
import { playSuccessSound } from "@/lib/sound";
import { useToastStore } from "@/stores/useToastStore";
import type { PracticeAnswer } from "@/types/question";
import { Mic, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type SpeakAnswer = PracticeAnswer & { hasAudio?: boolean; transcript?: string };
type Phase = "idle" | "prep" | "talk" | "save" | "done" | "fail";

/** Câu nói trong phòng thi: đếm giờ chuẩn bị, có tiếng chuông, rồi thu đến khi hết giờ. */
export function Recorder({ prompt, prep, seconds, value, tone = "ok", onChange, onUpload, hint }: { prompt: string; prep: number; seconds: number; value?: SpeakAnswer | null; tone?: BarTone; onChange: (a: SpeakAnswer) => void; onUpload?: (r: Recording) => Promise<SpeakAnswer>; hint?: string }) {
  const toast = useToastStore((s) => s.addToast);
  const [phase, setPhase] = useState<Phase>(value?.text || value?.hasAudio ? "done" : "idle");
  const [left, setLeft] = useState(prep);
  const [levels, setLevels] = useState<number[]>([]);
  const [mine, setMine] = useState<string>();
  const rec = useRef<Rec | null>(null);
  const last = useRef<Recording | null>(null);
  const alive = useRef(true);
  const finish = useRef<() => void>(undefined);

  const consent = useVoiceConsent();
  const talk = async () => {
    try {
      rec.current = await startRecording({ lang: hasHan(prompt) ? "zh-CN" : "en-US", onLevel: (v) => setLevels((l) => [...l.slice(-43), v]) });
    } catch (e) {
      setPhase("idle");
      return toast(micError(e), "error", 6000);
    }
    if (!alive.current) return rec.current?.cancel();
    playSuccessSound();
    setLeft(seconds);
    setPhase("talk");
  };
  const send = async () => {
    const r = last.current;
    if (!r) return;
    setPhase("save");
    try {
      if (onUpload) onChange(await onUpload(r));
      else onChange({ text: r.transcript });
      if (alive.current) setPhase("done");
    } catch (e) {
      // Chưa gửi được tiếng thì ít nhất phần chép lời đã nằm trong bài
      if (r.transcript) onChange({ text: r.transcript });
      if (alive.current) setPhase("fail");
      toast(errorMessage(e, "Chưa gửi được bài nói."), "error", 6000);
    }
  };
  const begin = () => {
    if (!prep) return void talk();
    setLeft(prep);
    setPhase("prep");
  };
  finish.current = async () => {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    setPhase("save");
    last.current = await r.stop();
    if (alive.current) setMine(last.current.url);
    await send();
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      finish.current?.();
    };
  }, []);
  const tick = useRef<() => void>(undefined);
  tick.current = () => {
    if (left > 1) return setLeft(left - 1);
    if (phase === "prep") void talk();
    else finish.current?.();
  };
  useEffect(() => {
    if (phase !== "prep" && phase !== "talk") return;
    const t = setInterval(() => tick.current?.(), 1000);
    return () => clearInterval(t);
  }, [phase]);

  return (
    <section className="flex flex-col items-center justify-center text-center gap-4.5 p-5 sm:p-7 rounded-[24px] bg-surface border border-line-2">
      <span role="status" className="text-[15px] font-semibold text-ok">
        {{ idle: "Sẵn sàng", prep: "Đang chuẩn bị", talk: "Đang ghi âm", save: "Đang lưu bài nói", done: "Đã thu xong", fail: "Chưa gửi được" }[phase]}
      </span>
      {["idle", "prep", "talk"].includes(phase) && <span className="font-heading tracking-[-0.01em] text-balance text-[48px] font-extrabold tabular-nums">{clock(phase === "idle" ? seconds : left)}</span>}
      <div className="flex items-center w-full max-w-105" aria-hidden>
        <Wave bars={44} tone={tone} h={56} levels={phase === "talk" ? levels : undefined} done={phase === "done" ? 1 : 0} />
      </div>
      <p className="text-[15px] text-ink-2 leading-[1.5]">{hint ?? (phase === "idle" ? `Chuẩn bị ${prep} giây, nói tối đa ${clock(seconds)}.` : phase === "talk" ? "Nói đến khi hết giờ, hoặc bấm Nói xong." : phase === "fail" ? "Bản ghi còn trên máy. Có mạng rồi bấm Gửi lại, đừng rời câu này." : phase === "done" ? "Bạn sang câu tiếp được rồi." : "Nghĩ ý chính, có tiếng chuông thì bắt đầu nói.")}</p>
      <div className="flex items-center flex-wrap justify-center gap-2.5">
        {phase === "idle" && (
          <Btn icon={Mic} onClick={() => consent.ask(begin)}>
            Bắt đầu
          </Btn>
        )}
        {phase === "prep" && (
          <Btn kind="sec" onClick={() => void talk()}>
            Nói luôn
          </Btn>
        )}
        {phase === "talk" && (
          <Btn kind="sec" onClick={() => finish.current?.()}>
            Nói xong
          </Btn>
        )}
        {phase === "fail" && <Btn onClick={() => void send()}>Gửi lại</Btn>}
        {(phase === "done" || phase === "fail") && mine && <IconBtn icon={Play} label="Nghe lại bài nói" className="bg-line-2" onClick={() => void new Audio(mine).play()} />}
      </div>
      {consent.modal}
    </section>
  );
}
