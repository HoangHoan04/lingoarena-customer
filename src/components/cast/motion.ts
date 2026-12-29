import { FACE, TRAIT, Z } from "./art";

export type Who = "nghe" | "mai" | "bin" | "khoa" | "sau" | "my";
/** Tám trạng thái chung, thêm vẫy chào và đi bộ của Nghé. */
export type Mood = "dung" | "vui" | "buon" | "nghi" | "noi" | "mung" | "covu" | "ngu" | "chao" | "di";
export type Pose = Record<string, number>;

const S = Math.sin;
const PI = Math.PI;

const NGHE: Record<Mood, (t: number) => Pose> = {
  dung: (t) => ({ sy: 1 + S(t * 2.2) * 0.012, sx: 1 - S(t * 2.2) * 0.008, hy: S(t * 2.2 - 0.5) * 2, earL: S(t * 1.1) * 3, earR: S(t * 1.1 + 0.4) * 3, tail: S(t * 4) * 12, tag: S(t * 1.6) * 3, turn: S(t * 1.6) * 0.45, lx: S(t * 1.6) * 3 }),
  vui: (t) => ({ y: -Math.abs(S(t * 5)) * 12, sy: 1 + S(t * 10) * 0.02, hr: S(t * 5) * 5, earL: -16 + S(t * 10) * 8, earR: -16 + S(t * 10 + 0.5) * 8, tail: S(t * 10) * 20, tag: S(t * 5) * 12, aLx: -14, aLy: -46 + S(t * 10) * 7, aRx: 14, aRy: -46 - S(t * 10) * 7, aLb: -20, aRb: 20 }),
  buon: (t) => ({ sy: 0.965 + S(t * 1.4) * 0.008, sx: 1.015, hy: 9, hr: -5 + S(t * 3) * 3, earL: 36, earR: 36, tail: 24 + S(t * 0.9) * 3, aLx: 20, aLy: 8, aRx: -20, aRy: 8, turn: -0.25, tear: 0.7 + 0.3 * S(t * 2.4) }),
  nghi: (t) => ({ hr: 7 + S(t * 1.3) * 2, hx: 3, earL: -10, earR: 14 + S(t * 6) * 6, tail: S(t * 1.5) * 12, turn: 0.5, aRx: -32, aRy: -68 + S(t * 5) * 3, aRb: 34, aLx: 26, aLy: -6, aLb: -16, rot: 1.5 }),
  noi: (t) => ({ hr: S(t * 2.3) * 4, hy: S(t * 4.6) * 2, earL: -4 + S(t * 2.3) * 5, earR: -4 - S(t * 2.3) * 5, tail: S(t * 3) * 12, tag: S(t * 2.3) * 4, aLx: -10 + S(t * 2.3) * 6, aLy: -26 + S(t * 2.3) * 14, aLb: -14, aRx: 8 + S(t * 2.3 + 1) * 6, aRy: -30 + S(t * 2.3 + 1.6) * 16, aRb: 14, turn: S(t * 1.1) * 0.3 }),
  mung: (t) => {
    const q = (t * 1.35) % 1;
    const h = q < 0.72 ? S((q / 0.72) * PI) : 0;
    const g = q >= 0.72 ? S(((q - 0.72) / 0.28) * PI) : 0;
    return { y: -h * 62, sy: 1 + h * 0.05 - g * 0.12, sx: 1 - h * 0.03 + g * 0.09, hr: S(t * 4.2) * 6, earL: -26 + h * 46 - 10 * g, earR: -26 + h * 46 - 10 * g, tail: -20 + h * 40, tag: h * -14 + S(t * 9) * 8, aLx: -18, aLy: -128 + S(t * 9) * 8, aLb: -14, aRx: 18, aRy: -128 - S(t * 9) * 8, aRb: 14, legL: h * 14, legR: -h * 14 };
  },
  covu: (t) => ({ y: -Math.abs(S(t * 3.5)) * 8, rot: S(t * 3.5) * 3, hr: -S(t * 3.5) * 5, earL: -14 + S(t * 7) * 6, earR: -14 - S(t * 7) * 6, tail: S(t * 7) * 16, tag: S(t * 3.5) * 10, aLx: -6, aLy: -54 + S(t * 7) * 8, aLb: -26, aRx: 30 + S(t * 7) * 8, aRy: -98, aRb: 12 }),
  ngu: (t) => ({ sy: 0.96 + S(t * 3) * 0.022, sx: 1.02 - S(t * 3) * 0.012, hy: 12 + S(t * 3) * 3, hr: 9 + S(t * 3) * 1.5, earL: 26, earR: 30, tail: 28, tag: 1, aLx: 30, aLy: -2, aLb: -14, aRx: -30, aRy: -2, aRb: 14 }),
  chao: (t) => ({ sy: 1 + S(t * 6) * 0.012, hr: 4 + S(t * 6) * 3, earL: -10 + S(t * 12) * 6, earR: -10 + S(t * 12 + 0.5) * 6, tail: S(t * 9) * 16, tag: S(t * 6) * 6, aRx: 26 + S(t * 13) * 15, aRy: -132, aRb: 16, aLx: 4, aLy: -4 }),
  di: (t) => {
    const w = S(t * 8);
    return { y: -Math.abs(S(t * 8)) * 7, rot: w * 2.2, hr: -w * 3, earL: -6 + S(t * 16) * 5, earR: -6 - S(t * 16) * 5, tail: w * 16, tag: w * 9, aLx: w * 7, aLy: -10 + w * 14, aRx: w * 7, aRy: -10 - w * 14, legL: w > 0 ? w * 15 : 0, legR: w < 0 ? -w * 15 : 0 };
  },
};

/** Tính cách: biên độ, nhịp và cách đứng của từng người. */
const WAYS: Record<Exclude<Who, "nghe">, { a: number; v: number; sway?: number; shiver?: number }> = {
  mai: { a: 0.6, v: 0.9 },
  bin: { a: 1.35, v: 1.2 },
  khoa: { a: 0.9, v: 1.1, shiver: 1 },
  sau: { a: 1.05, v: 0.85, sway: 1 },
  my: { a: 0.5, v: 0.95 },
};

const BASE: Partial<Record<Mood, Pose>> = {
  vui: { aLx: -14, aLy: -34, aLb: -10, hr: 3 },
  buon: { hy: 5, hr: -4, aLy: 4, sy: 0.98 },
  nghi: { hr: 5 },
  noi: { aLx: -12, aLy: -30, aLb: -12, hr: -2 },
  mung: { aLx: -20, aLy: -130, aLb: -8, aRy: -30 },
  covu: { aLx: -16, aLy: -90, aLb: -16 },
  chao: { aLx: -18, aLy: -122, aLb: -10, hr: 3 },
  ngu: { hy: 6 },
};
const OFF_L = { aLx: 0, aLy: 0, aLb: 0 };
// Khoa ôm sách bằng tay trái nên giơ tay phải
const OWN: Partial<Record<Who, Partial<Record<Mood, Pose>>>> = {
  khoa: {
    vui: { ...OFF_L, aRx: 26, aRy: -84, aRb: 8 },
    noi: { ...OFF_L, aRx: 28, aRy: -62, aRb: 2 },
    mung: { ...OFF_L, aRx: 22, aRy: -150, aRb: 22, hr: 4 },
    covu: { ...OFF_L, aRx: 24, aRy: -120, aRb: 10 },
    chao: { ...OFF_L, aRx: 26, aRy: -140, aRb: 20 },
  },
  bin: { vui: { aLx: -8, aLy: -92, aLb: -16 }, noi: { aLx: -10, aLy: -74, aLb: -20 } },
};

function swing(who: Exclude<Who, "nghe">, mood: Mood, time: number): Pose {
  const { a, v, sway = 0, shiver = 0 } = WAYS[who];
  const t = time * v;
  const free = who === "khoa" ? "aR" : "aL";
  const out: Pose = {};
  const hop = (rate: number, h: number) => {
    const q = (t * rate) % 1;
    const up = q < 0.7 ? S((q / 0.7) * PI) : 0;
    const land = q >= 0.7 ? S(((q - 0.7) / 0.3) * PI) : 0;
    out.y = -up * h * a;
    out.sy = up * 0.04 * a - land * 0.08 * a;
    out.sx = -up * 0.025 * a + land * 0.06 * a;
  };
  switch (mood) {
    case "dung":
      Object.assign(out, { sy: S(t * 2.4) * 0.01, hy: S(t * 2.4) * 1.6, turn: S(t * 1.7) * 0.4, lx: S(t * 1.7) * 2.5, aLy: S(t * 2.4) * 3, aRy: S(t * 2.4) * 2 });
      break;
    case "vui":
      hop(1.7, 15);
      Object.assign(out, { hr: S(t * 5) * 5 * a, [`${free}y`]: S(t * 11) * 10 * a, [`${free}x`]: S(t * 11) * 5 * a });
      break;
    case "buon":
      Object.assign(out, { hr: S(t * 3) * 3, hy: S(t * 2) * 1.5, turn: S(t * 3) * 0.2, tear: S(t * 2.4) * 0.3 });
      break;
    case "nghi":
      Object.assign(out, { hr: S(t * 2) * 3, turn: S(t * 1.4) * 0.35, aRy: S(t * 5) * 3 });
      break;
    case "noi":
      Object.assign(out, { hr: S(t * 2.6) * 4 * a, hy: S(t * 5.2) * 1.6, turn: S(t * 1.2) * 0.3, [`${free}x`]: S(t * 2.6) * 8 * a, [`${free}y`]: S(t * 5.2) * 14 * a, sy: S(t * 5.2) * 0.008 });
      break;
    case "mung":
      hop(1.35, 46);
      Object.assign(out, { hr: S(t * 5) * 6 * a, [`${free}y`]: S(t * 10) * 10 * a, [`${free}x`]: S(t * 10) * 9 * a, aRy: free === "aR" ? S(t * 10) * 10 * a : S(t * 8) * 8 * a });
      break;
    case "covu":
      Object.assign(out, { y: -Math.abs(S(t * 3.6)) * 9 * a, rot: S(t * 3.6) * 3.5 * a, hr: -S(t * 3.6) * 4 * a, [`${free}y`]: S(t * 7.2) * 16 * a, [`${free}x`]: S(t * 7.2) * 6 * a });
      break;
    case "chao":
      Object.assign(out, { hr: S(t * 5) * 3, [`${free}x`]: S(t * 13) * 15 * a, sy: S(t * 5) * 0.008 });
      break;
    case "ngu":
      Object.assign(out, { hy: S(t * 3) * 3, hr: S(t * 3) * 1.5, sy: S(t * 3) * 0.014 });
      break;
    case "di":
      Object.assign(out, { y: -Math.abs(S(t * 7)) * 6, rot: S(t * 7) * 2.4 });
  }
  // Bà Sáu đung đưa cả người, Khoa hơi run khi lo
  if (sway && mood !== "ngu") out.rot = (out.rot ?? 0) + S(t * 3) * 1.6 * sway;
  if (shiver && (mood === "buon" || mood === "nghi")) out.hx = S(t * 42) * 1.1 * shiver;
  return out;
}

const faceKey = (m: Mood) => (m === "chao" ? "vui" : m === "di" ? "dung" : m);
const REST_AT: Partial<Record<Mood, number>> = { mung: 0, vui: 0, covu: 0, buon: 1.3, ngu: 0.6, nghi: 0.4 };

/** Tư thế nghỉ của một trạng thái, cũng là hình tĩnh khi máy tắt chuyển động. */
export function rest(who: Who, mood: Mood): Pose {
  const face = TRAIT[who]({ ...FACE[faceKey(mood)] }) as Pose;
  const body: Pose = who === "nghe" ? NGHE[mood](REST_AT[mood] ?? 0) : { ...BASE[mood], ...OWN[who]?.[mood] };
  return { ...Z, ...face, ...body, conf: 0 };
}

/** Tư thế ở giây `t`; `env` từ 0 (đứng nghỉ) tới 1 (hết biên độ). */
export function moving(who: Who, mood: Mood, t: number, env: number): Pose {
  const p = rest(who, mood);
  if (mood === "mung") p.conf = env;
  if (env <= 0) return p;
  if (who === "nghe") {
    const m = NGHE[mood](t);
    for (const k in m) p[k] += (m[k] - p[k]) * env;
  } else {
    const o = swing(who, mood, t);
    for (const k in o) p[k] = (p[k] ?? 0) + o[k] * env;
  }
  return p;
}

/** Khẩu hình: nửa bề ngang, độ cong, độ mở. Cùng bộ 15 dáng miệng với nhân vật 3D. */
export const MOUTH: Record<string, [number, number, number]> = {
  Sil: [12, 5, 0], PP: [11, 2, 0], FF: [13, 3, 2.5], TH: [12, 3, 5], DD: [13, 4, 5], KK: [13, 4, 7], CH: [9, 1, 7], SS: [15, 5, 3],
  nn: [13, 4, 4], RR: [9, 1, 6], aa: [15, 4, 15], E: [17, 6, 9], I: [18, 7, 6], O: [9, 0, 14], U: [7, 0, 9],
};
