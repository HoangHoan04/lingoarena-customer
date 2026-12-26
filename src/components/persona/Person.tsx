"use client";

import { cn } from "@/lib/utils";
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { PersonLook } from "./people";
import type { PersonStage, PersonState } from "./stage";

export type PersonHandle = {
  /** Bắt đầu mấp máy theo câu đang đọc. */
  speak: (text: string, rate?: number) => void;
  /** Giọng đọc vừa tới chữ thứ `at`. */
  word: (at: number) => void;
};

/** Nhân vật AI dạng 3D. `children` hiện trong lúc tải, `onFail` báo máy không hiện được hình 3D. */
export default function Person({ look, state, label, className, children, onFail, ref }: { look: PersonLook; state: PersonState; label: string; className?: string; children?: ReactNode; onFail: () => void; ref?: Ref<PersonHandle> }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<PersonStage | null>(null);
  const line = useRef<{ text: string; rate: number } | null>(null);
  const now = useRef(state);
  const fail = useRef(onFail);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    now.current = state;
    fail.current = onFail;
  });

  useImperativeHandle(ref, () => ({
    speak: (text, rate = 1) => {
      line.current = { text, rate };
      stage.current?.speak(text, { rate });
    },
    word: (at) => stage.current?.syncTo(at),
  }), []);

  const { id, glasses, headset, scene } = look;
  useEffect(() => {
    let off = false;
    let made: PersonStage | null = null;
    (async () => {
      const { PersonStage } = await import("./stage");
      if (off || !host.current) return;
      // Điện thoại vẽ ở độ nét vừa phải để đỡ nóng máy
      made = new PersonStage(host.current, { backdrop: scene, pixelRatio: window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2 });
      made.setWear({ glasses, headset });
      await made.load(id);
      if (off) return;
      stage.current = made;
      // Tải xong khi câu đang đọc dở thì mấp máy tiếp, nhịp chữ sau sẽ chỉnh lại cho khớp
      if (now.current === "speaking" && line.current) made.speak(line.current.text, { rate: line.current.rate });
      else made.setState(now.current);
      setShown(true);
    })().catch(() => !off && fail.current());
    return () => {
      off = true;
      stage.current = null;
      made?.dispose();
      setShown(false);
    };
  }, [id, glasses, headset, scene]);

  useEffect(() => {
    if (state !== "speaking") stage.current?.setState(state);
  }, [state]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div ref={host} role="img" aria-label={label} className={cn("absolute inset-0 transition-opacity duration-500", !shown && "opacity-0")} />
      {!shown && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">{children}</div>}
    </div>
  );
}
