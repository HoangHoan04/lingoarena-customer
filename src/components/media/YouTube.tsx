"use client";

import { cn } from "@/lib/utils";
import { VideoOff } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

type YTPlayer = {
  seekTo: (s: number, a: boolean) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  setPlaybackRate: (r: number) => void;
  getCurrentTime: () => number;
  destroy: () => void;
};
type YTApi = { Player: new (el: HTMLElement, o: unknown) => YTPlayer };
const yt = () => (window as unknown as { YT?: YTApi }).YT;

let loading: Promise<YTApi> | null = null;
function loadApi() {
  loading ??= new Promise<YTApi>((ok, bad) => {
    const w = window as unknown as { onYouTubeIframeAPIReady?: () => void };
    if (yt()?.Player) return ok(yt()!);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      ok(yt()!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => bad(new Error("yt"));
    document.head.appendChild(s);
    setTimeout(() => (yt()?.Player ? ok(yt()!) : bad(new Error("yt"))), 15000);
  });
  loading.catch(() => (loading = null));
  return loading;
}

export type YouTubeHandle = { play: (from: number, to?: number) => void; toggle: () => void; rate: (r: number) => void };

/** Khung video YouTube, phát được từng đoạn. */
export function YouTube({ id, onState, onTime, ref, className }: { id: string; onState?: (playing: boolean) => void; onTime?: (s: number) => void; ref?: Ref<YouTubeHandle>; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const stop = useRef<number | null>(null);
  const playing = useRef(false);
  const cb = useRef({ onState, onTime });
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    cb.current = { onState, onTime };
  });
  useEffect(() => {
    let alive = true;
    const host = document.createElement("div");
    box.current?.appendChild(host);
    const root = box.current;
    loadApi()
      .then((api) => {
        if (!alive) return;
        player.current = new api.Player(host, {
          videoId: id,
          width: "100%",
          height: "100%",
          playerVars: { controls: 1, rel: 0, playsinline: 1, cc_load_policy: 0, iv_load_policy: 3 },
          events: {
            onStateChange: (e: { data: number }) => {
              playing.current = e.data === 1;
              cb.current.onState?.(playing.current);
            },
            onError: () => setFailed(true),
          },
        });
      })
      .catch(() => alive && setFailed(true));
    const tick = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime || !playing.current) return;
      const t = p.getCurrentTime();
      cb.current.onTime?.(t);
      if (stop.current != null && t >= stop.current) {
        stop.current = null;
        p.pauseVideo();
      }
    }, 120);
    return () => {
      alive = false;
      clearInterval(tick);
      player.current?.destroy?.();
      player.current = null;
      if (root) root.innerHTML = "";
    };
  }, [id]);
  useImperativeHandle(ref, () => ({
    play: (from, to) => {
      const p = player.current;
      if (!p?.seekTo) return;
      stop.current = to ?? null;
      p.seekTo(from, true);
      p.playVideo();
    },
    toggle: () => {
      stop.current = null;
      if (playing.current) player.current?.pauseVideo();
      else player.current?.playVideo?.();
    },
    rate: (r) => player.current?.setPlaybackRate?.(r),
  }));
  return (
    <div className={cn("relative aspect-video rounded-[20px] bg-night overflow-hidden", className)}>
      <div ref={box} className="absolute inset-0 [&_iframe]:w-full [&_iframe]:h-full" />
      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-2.5 p-6 bg-night text-on-night">
          <VideoOff size={34} aria-hidden />
          <p className="text-base leading-[1.5]">Không mở được video. Mạng của bạn có thể đang chặn YouTube, hoặc video đã bị gỡ.</p>
        </div>
      )}
    </div>
  );
}
