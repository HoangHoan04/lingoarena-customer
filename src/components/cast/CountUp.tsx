"use client";

import { useEffect, useState } from "react";
import { useCalm } from "./calm";

/** Số đếm lên trong 0,8 giây. Máy tắt chuyển động thì hiện ngay số cuối. */
export function CountUp({ to, prefix = "", suffix = "" }: { to: number; prefix?: string; suffix?: string }) {
  const still = useCalm();
  const [k, setK] = useState(0);
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const q = Math.min(1, Math.max(0, now - t0) / 800);
      setK(1 - (1 - q) ** 3);
      if (q < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, still]);
  return (
    <span className="tabular-nums">
      <span aria-hidden>
        {prefix}
        {Math.round(to * (still ? 1 : k))}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {to}
        {suffix}
      </span>
    </span>
  );
}
