"use client";

import { IconBtn } from "@/components/kit";
import { cn } from "@/lib/utils";
import { Captions, Gauge, Maximize, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

export type PlayerRef = { time: () => number; seek: (s: number) => void };
export const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`;
};
type Props = { start?: number; onTick: (seconds: number, duration: number) => void; onEnd?: () => void; ref?: Ref<PlayerRef> };

/** Video YouTube: dùng bộ điều khiển của YouTube, chỉ nghe thời điểm đang phát để lưu tiến độ. */
export function YoutubePlayer({ id, start = 0, onTick, onEnd, ref }: Props & { id: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const pos = useRef(start);
  const cb = useRef({ onTick, onEnd });
  const [from] = useState(Math.floor(start));
  useEffect(() => {
    cb.current = { onTick, onEnd };
  });
  const send = useCallback((func: string, args: unknown[] = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube-nocookie.com"), []);
  useImperativeHandle(ref, () => ({ time: () => pos.current, seek: (s) => (send("seekTo", [s, true]), send("playVideo")) }), [send]);
  useEffect(() => {
    let duration = 0;
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data) as { info?: { currentTime?: number; duration?: number; playerState?: number } | number };
        if (!d.info || typeof d.info !== "object") return;
        duration = d.info.duration || duration;
        if (d.info.currentTime != null) {
          pos.current = d.info.currentTime;
          cb.current.onTick(d.info.currentTime, duration);
        }
        if (d.info.playerState === 0) cb.current.onEnd?.();
      } catch {
        /* tin nhắn của trang khác */
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  return (
    <iframe
      ref={frame}
      title="Video bài học"
      src={`https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0&playsinline=1&start=${from}`}
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "https://www.youtube-nocookie.com")}
      className="w-full aspect-video rounded-[20px] bg-night border-0"
    />
  );
}

const RATES = [0.75, 1, 1.25, 1.5, 2];
export function FilePlayer({ url, captions, audio, start = 0, onTick, onEnd, ref }: Props & { url: string; captions?: string; audio?: boolean }) {
  const el = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ on: false, t: start, d: 0, bad: false });
  const [rate, setRate] = useState(1);
  const [cc, setCc] = useState(false);
  useImperativeHandle(ref, () => ({
    time: () => el.current?.currentTime ?? 0,
    seek: (s) => {
      if (!el.current) return;
      el.current.currentTime = s;
      void el.current.play();
    },
  }));
  const toggle = () => {
    const v = el.current;
    if (v?.paused) void v.play().catch(() => {});
    else v?.pause();
  };
  return (
    <div ref={box} className={cn("group relative w-full rounded-[20px] bg-night overflow-hidden", audio ? "h-56" : "aspect-video")}>
      <video
        ref={el}
        src={url}
        playsInline
        crossOrigin={captions ? "anonymous" : undefined}
        className="w-full h-full object-contain"
        onClick={toggle}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (start > 2 && start < v.duration - 5) v.currentTime = start;
          setSt((x) => ({ ...x, d: v.duration || 0 }));
        }}
        onPlay={() => setSt((x) => ({ ...x, on: true }))}
        onPause={() => setSt((x) => ({ ...x, on: false }))}
        onTimeUpdate={(e) => {
          const { currentTime: t, duration: d } = e.currentTarget;
          setSt((x) => ({ ...x, t }));
          onTick(t, d);
        }}
        onEnded={onEnd}
        onError={() => setSt((x) => ({ ...x, bad: true }))}
      >
        {captions && <track kind="captions" src={captions} label="Phụ đề" />}
      </video>
      {st.bad ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-on-night">Không phát được tệp này. Kiểm tra mạng rồi tải lại trang.</p>
      ) : (
        !st.on && (
          <button type="button" aria-label="Phát" onClick={toggle} className="absolute inset-0 grid place-items-center text-on-night cursor-pointer">
            <Play size={76} strokeWidth={1.2} aria-hidden />
          </button>
        )
      )}
      <div className={cn("absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3 pt-12 sm:p-4 sm:pt-14 bg-linear-to-t from-black/75 to-transparent transition-opacity", st.on && !audio && "opacity-0 group-hover:opacity-100 focus-within:opacity-100")}>
        <input
          type="range"
          aria-label="Vị trí trong bài"
          min={0}
          max={st.d || 1}
          step={1}
          value={Math.min(st.t, st.d || 1)}
          onChange={(e) => {
            if (el.current) el.current.currentTime = Number(e.target.value);
          }}
          className="w-full h-1.5 accent-[var(--gold)] cursor-pointer"
        />
        <div className="flex items-center gap-2 text-on-night">
          <IconBtn icon={st.on ? Pause : Play} label={st.on ? "Tạm dừng" : "Phát"} onClick={toggle} className="bg-white text-ink-fixed" />
          <span className="text-[15px] tabular-nums">
            {clock(st.t)} / {clock(st.d)}
          </span>
          <span className="flex-1" />
          {captions && (
            <IconBtn
              icon={Captions}
              label={cc ? "Tắt phụ đề" : "Bật phụ đề"}
              onClick={() => {
                const tr = el.current?.textTracks[0];
                if (tr) tr.mode = cc ? "hidden" : "showing";
                setCc(!cc);
              }}
              className="bg-white text-ink-fixed"
            />
          )}
          <button
            type="button"
            aria-label={`Tốc độ ${rate} lần, bấm để đổi`}
            onClick={() => {
              const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
              if (el.current) el.current.playbackRate = r;
              setRate(r);
            }}
            className="flex items-center gap-1.5 h-11 px-3 rounded-[12px] bg-white text-ink-fixed text-sm font-bold cursor-pointer"
          >
            <Gauge size={20} aria-hidden />
            {String(rate).replace(".", ",")}x
          </button>
          {!audio && <IconBtn icon={Maximize} label="Toàn màn hình" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())} className="bg-white text-ink-fixed" />}
        </div>
      </div>
    </div>
  );
}
