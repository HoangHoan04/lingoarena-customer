"use client";

import { cn } from "@/lib/utils";
import { createElement, useEffect, useSyncExternalStore, type ReactNode } from "react";
import type FigureType from "./Figure";
import type { Mood, Who } from "./motion";

/** Khung hình: gương mặt và cả người. Nhảy hay bong bóng nghĩ được phép tràn ra ngoài khung. */
const FACE_BOX: Record<Who, string> = {
  nghe: "24 6 356 246",
  mai: "60 0 280 206",
  bin: "58 116 312 200",
  khoa: "60 14 280 200",
  sau: "58 38 312 226",
  my: "70 26 280 206",
};
const FULL_BOX: Record<Who, string> = {
  nghe: "20 0 360 420",
  mai: "50 10 300 450",
  bin: "50 110 300 350",
  khoa: "50 10 300 450",
  sau: "50 40 320 420",
  my: "50 30 300 430",
};

let Figure: typeof FigureType | undefined;
let loading: Promise<void> | undefined;
const waiting = new Set<() => void>();
/** Nét vẽ nhân vật tải riêng, sau khi trang đã hiện. */
export function loadCast() {
  loading ??= import("./Figure").then(
    (m) => {
      Figure = m.default;
      waiting.forEach((w) => w());
    },
    () => {
      loading = undefined;
    },
  );
  return loading;
}
const subscribe = (cb: () => void) => {
  waiting.add(cb);
  return () => {
    waiting.delete(cb);
  };
};

/** Nhân vật 2D. `size` là bề ngang; chỗ được giữ sẵn nên trang không giật khi nhân vật hiện ra. */
export function Buddy({
  who,
  mood = "dung",
  bust = false,
  size,
  talk,
  loop,
  fallback,
  className,
}: {
  who: Who;
  mood?: Mood;
  bust?: boolean;
  size: number;
  talk?: boolean;
  loop?: boolean;
  /** Hiện trong lúc nét vẽ chưa tải xong. */
  fallback?: ReactNode;
  className?: string;
}) {
  const F = useSyncExternalStore(subscribe, () => Figure, () => undefined);
  useEffect(() => void loadCast(), []);
  const box = (bust ? FACE_BOX : FULL_BOX)[who];
  const [, , w, h] = box.split(" ").map(Number);
  return (
    <span aria-hidden data-buddy={who} data-mood={mood} className={cn("flex items-center justify-center flex-none pointer-events-none select-none dark:bg-[radial-gradient(closest-side,rgba(160,182,250,.42),transparent)]", className)} style={{ width: size, height: Math.round((size * h) / w) }}>
      {F ? createElement(F, { who, mood, bust, viewBox: box, talk, loop }) : fallback}
    </span>
  );
}

export type { Mood, Who };
