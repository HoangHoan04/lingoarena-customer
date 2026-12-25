"use client";

import { IconBtn, Segmented, Wave } from "@/components/kit";
import { clock } from "@/hooks/useCountdown";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { resolveMediaUrl } from "@/lib/vocab";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Trình phát bài nghe: tua 5 giây, đổi tốc độ. Không có tệp âm thanh thì máy đọc bản chép lời.
 * `seek` để nhảy tới một đoạn từ bên ngoài.
 */
export function AudioPlayer({
  url,
  script,
  seek,
  once,
  onEnd,
  compact,
}: {
  url?: string | null;
  script?: string | null;
  seek?: { from: number; to?: number; n: number } | null;
  /** Chế độ thi: chỉ nghe một lần, không tua, không dừng. */
  once?: boolean;
  onEnd?: () => void;
  compact?: boolean;
}) {
  const src = resolveMediaUrl(url);
  const el = useRef<HTMLAudioElement>(null);
  const stopAt = useRef<number | null>(null);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState("1");
  const [broken, setBroken] = useState(false);
  const [used, setUsed] = useState(false);
  const tts = !src || broken;

  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    if (el.current) el.current.playbackRate = Number(rate);
  }, [rate]);
  useEffect(() => {
    if (!seek || !el.current) return;
    el.current.currentTime = seek.from;
    stopAt.current = seek.to ?? null;
    void el.current.play().catch(() => undefined);
  }, [seek]);

  const toggle = () => {
    if (once && used) return;
    if (once) setUsed(true);
    if (tts) {
      if (on) {
        stopSpeaking();
        return setOn(false);
      }
      if (!script) return;
      setOn(true);
      speak(script, hasHan(script) ? "zh-Hans" : "en", {
        rate: Number(rate),
        onEnd: () => {
          setOn(false);
          onEnd?.();
        },
      });
      return;
    }
    const a = el.current;
    if (!a) return;
    stopAt.current = null;
    if (a.paused) void a.play().catch(() => setBroken(true));
    else a.pause();
  };
  const jump = (d: number) => {
    if (el.current) el.current.currentTime = Math.max(0, Math.min(dur, el.current.currentTime + d));
  };
  const pc = dur ? t / dur : 0;
  return (
    <div className="flex flex-col gap-4">
      {src && (
        <audio
          ref={el}
          src={src}
          preload="metadata"
          onPlay={() => setOn(true)}
          onPause={() => setOn(false)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => {
            const a = e.currentTarget;
            setT(a.currentTime);
            if (stopAt.current != null && a.currentTime >= stopAt.current) {
              a.pause();
              stopAt.current = null;
            }
          }}
          onEnded={onEnd}
          onError={() => setBroken(true)}
        />
      )}
      <div className="flex items-center gap-3">
        {!tts && !once && <IconBtn icon={RotateCcw} label="Lùi 5 giây" className="bg-line-2" onClick={() => jump(-5)} />}
        <IconBtn icon={on ? Pause : Play} label={once && used ? (on ? "Đang phát, chỉ nghe một lần" : "Đã nghe") : on ? "Dừng" : "Phát"} size={compact ? 52 : 64} iconSize={compact ? 22 : 28} className="bg-brand text-on-brand rounded-full" disabled={once && used} onClick={toggle} />
        {!tts && !once && <IconBtn icon={RotateCw} label="Tới 5 giây" className="bg-line-2" onClick={() => jump(5)} />}
        {!tts && dur > 0 && (
          <span className="text-[15px] tabular-nums text-ink-2">
            {clock(t)} / {clock(dur)}
          </span>
        )}
        {tts && <span className="text-sm text-ink-2 leading-[1.45]">{script ? "Máy đọc bản chép lời, vì bài này chưa có tệp âm thanh." : "Bài này chưa có âm thanh."}</span>}
      </div>
      {!compact && !tts && (
        <div className="relative flex items-center">
          <Wave bars={48} h={52} done={pc} />
          {!once && (
            <input type="range" aria-label="Vị trí trong bài nghe" min={0} max={dur || 1} step={0.1} value={t} onChange={(e) => el.current && (el.current.currentTime = Number(e.target.value))} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          )}
        </div>
      )}
      {!once && (
        <Segmented
          label="Tốc độ"
          value={rate}
          onChange={setRate}
          items={[
            { value: "0.75", label: "0,75x" },
            { value: "1", label: "1x" },
            { value: "1.25", label: "1,25x" },
          ]}
        />
      )}
    </div>
  );
}
