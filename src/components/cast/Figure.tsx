"use client";

import { visemesOf } from "@/components/persona/visemes";
import { getSpeaking, onSpeaking, type Speaking } from "@/lib/speech";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { draw } from "./art";
import { MOUTH, moving, rest, type Mood, type Pose, type Who } from "./motion";
import { calm, onCalm } from "./calm";

type Attrs = Record<string, Record<string, string | number>>;

/** Mỗi lần chuyển động dài chừng này rồi dừng hẳn, không vẽ lại khi đứng yên. */
const PLAY = 0.95;
const BLEND = 0.36;
const SNAP = /^(eye|mo|tear|zz|think|conf|blush|flag|sx|sy|arc)$/;

class Rig {
  private map: Record<string, Element> = {};
  private last: Record<string, string | number> = {};
  private raf = 0;
  private timer = 0;
  private clock = 0;
  private prev = 0;
  private t = 0;
  private play = PLAY;
  private power = 1;
  private cur: Pose;
  private from: Pose | null = null;
  private mouth: [number, number, number] = [14, 7, 0];
  private sp: { it: Speaking; seq: { at: number; to: number; v: string; ch: number }[]; len: number; shift: number; seen?: number } | null = null;
  private seen = true;
  mood: Mood;

  constructor(
    private el: SVGSVGElement,
    private who: Who,
    mood: Mood,
    private uid: string,
    private bust: boolean,
    private loop: boolean,
  ) {
    this.mood = mood;
    this.cur = rest(who, mood);
    el.querySelectorAll("[data-j]").forEach((q) => (this.map[q.getAttribute("data-j")!] = q));
  }

  start() {
    if (calm()) return this.still();
    this.t = 0;
    this.play = PLAY;
    this.power = 1;
    this.wake();
  }

  set(mood: Mood) {
    if (this.sp) {
      this.mood = mood;
      return;
    }
    this.from = this.cur;
    this.mood = mood;
    this.start();
  }

  setSeen(v: boolean) {
    this.seen = v;
    if (v) this.wake();
    else this.sleep();
  }

  speak(it: Speaking | null) {
    if (!it) {
      if (!this.sp) return;
      this.sp = null;
      this.from = this.cur;
      return this.start();
    }
    if (calm()) return;
    let at = 0;
    const seq = visemesOf(it.text || "la la la la la").map((m) => {
      const o = { at, to: at + m.span * 0.068, v: m.viseme as string, ch: m.at };
      at = o.to;
      return o;
    });
    this.sp = { it, seq, len: at || 1, shift: 0 };
    this.from = this.cur;
    this.t = 0;
    this.wake();
  }

  /** Dáng miệng ở thời điểm này của câu đang đọc. */
  private lips(): [number, number, number] {
    const { it, seq, len } = this.sp!;
    let s: number;
    if (it.audio) {
      const d = it.audio.duration;
      s = Number.isFinite(d) && d > 0 ? (it.audio.currentTime / d) * len : it.audio.currentTime;
    } else {
      const now = performance.now();
      // Trình duyệt báo đọc tới từ nào thì chỉnh lại nhịp cho khớp
      if (it.word && it.word.t !== this.sp!.seen) {
        this.sp!.seen = it.word.t;
        const m = seq.find((x) => x.ch >= it.word!.at);
        if (m) this.sp!.shift = m.at - ((it.word.t - it.from) / 1000) * it.rate;
      }
      s = ((now - it.from) / 1000) * it.rate + this.sp!.shift;
      if (!it.word && s > len) s %= len;
    }
    const m = seq.find((x) => s < x.to);
    return MOUTH[m?.v ?? "Sil"];
  }

  still() {
    this.sleep();
    this.from = null;
    this.paint((this.cur = rest(this.who, this.mood)));
  }

  private sleep() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.raf = 0;
  }

  private wake() {
    if (this.raf || !this.seen || calm()) return;
    clearTimeout(this.timer);
    this.prev = performance.now();
    this.raf = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - this.prev) / 1000);
    this.prev = now;
    this.clock += dt;
    this.t += dt;
    const { t, play } = this;
    const talking = !!this.sp;
    const mood = talking ? "noi" : this.mood;
    const on = talking || this.loop || t < play;
    // Vào nhanh, ra êm: hết giờ thì về đúng tư thế nghỉ
    const env = talking || this.loop ? Math.min(1, t * 4) : on ? Math.min(1, t * 6, (play - t) / (play * 0.35)) * this.power : 0;
    const p = moving(this.who, mood, t, env);
    p.t = this.clock;
    if (this.from) {
      const k = Math.min(1, t / BLEND);
      const back = 1 + 2.5 * (k - 1) ** 3 + 1.5 * (k - 1) ** 2;
      const soft = k * k * (3 - 2 * k);
      for (const q in p) {
        const f = this.from[q] ?? 0;
        if (q !== "t") p[q] = f + (p[q] - f) * (SNAP.test(q) ? soft : back);
      }
      if (k === 1) this.from = null;
    }
    const b = talking || this.loop ? this.clock % 2.7 : this.power < 1 ? t - 0.25 : 9;
    if (b > 0 && b < 0.16 && p.eye > 0.5) p.eye *= Math.abs(Math.cos((b / 0.16) * Math.PI));
    if (talking) {
      const v = this.lips();
      this.mouth = this.mouth.map((q, i) => q + (v[i] - q) * 0.42) as typeof this.mouth;
      [p.mw, p.mc, p.mo] = this.mouth;
    } else this.mouth = [p.mw, p.mc, p.mo];
    this.paint((this.cur = p));
    if (on || this.from) this.raf = requestAnimationFrame(this.step);
    else {
      this.raf = 0;
      // Lâu lâu chớp mắt, nhúc nhích một chút cho sống động
      this.timer = window.setTimeout(() => {
        this.t = 0;
        this.power = 0.5;
        this.play = 0.9;
        this.wake();
      }, 3200 + Math.random() * 3200);
    }
  };

  private paint(p: Pose) {
    const j = draw(this.who, this.bust ? { ...p, bare: 1, conf: 0, flag: 0 } : p, this.uid, "truoc").j as Attrs;
    for (const k in j) {
      const e = this.map[k];
      if (!e) continue;
      for (const q in j[k]) {
        const v = j[k][q];
        if (this.last[k + q] === v) continue;
        this.last[k + q] = v;
        e.setAttribute(q, String(v));
      }
    }
  }

  stop() {
    this.sleep();
  }
}

export type FigureProps = {
  who: Who;
  mood: Mood;
  bust: boolean;
  viewBox: string;
  /** Nhép miệng theo câu đang được đọc. */
  talk?: boolean;
  /** Lặp mãi, chỉ dùng khi đang tải. */
  loop?: boolean;
};

/** Gương mặt chỉ cắt cạnh dưới, để đầu vẫn nhô lên được khi nảy. */
const CUT = { clipPath: "inset(-40% -20% 0 -20%)" };

export default function Figure({ who, mood, bust, viewBox, talk, loop = false }: FigureProps) {
  const uid = "nv" + useId().replace(/[^\w]/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const rig = useRef<Rig | null>(null);
  const first = useRef(mood);
  const [initial] = useState(mood);
  // Dựng khung một lần cho mỗi nhân vật, sau đó chỉ đổi thuộc tính
  const html = useMemo(() => {
    const p = rest(who, initial);
    return { __html: draw(who, bust ? { ...p, bare: 1, conf: 0, flag: 0 } : p, uid, "truoc").s as string };
  }, [who, bust, uid, initial]);

  useEffect(() => {
    const el = ref.current!;
    const r = (rig.current = new Rig(el, who, first.current, uid, bust, loop));
    r.start();
    const io = new IntersectionObserver(([e]) => r.setSeen(e.isIntersecting));
    io.observe(el);
    const off = onCalm(() => (calm() ? r.still() : r.start()));
    return () => {
      r.stop();
      io.disconnect();
      off();
    };
  }, [who, bust, uid, loop]);

  useEffect(() => {
    first.current = mood;
    if (rig.current && rig.current.mood !== mood) rig.current.set(mood);
  }, [mood]);

  useEffect(() => {
    if (!talk) return;
    const on = () => rig.current?.speak(getSpeaking());
    if (getSpeaking()) on();
    const off = onSpeaking(on);
    return () => {
      off();
      rig.current?.speak(null);
    };
  }, [talk, who, bust]);

  return <svg ref={ref} viewBox={viewBox} width="100%" height="100%" overflow="visible" className="block" style={bust ? CUT : undefined} aria-hidden dangerouslySetInnerHTML={html} />;
}
