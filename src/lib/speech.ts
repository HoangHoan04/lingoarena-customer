import type { Lang } from "@/types/v2";

let current: HTMLAudioElement | null = null;
let accent: "US" | "UK" = "US";

/** Giọng Anh – Mỹ hoặc Anh – Anh theo cài đặt của người học. */
export const setAccent = (a: "US" | "UK") => {
  accent = a;
};

const bcp = (lang: Lang) => (lang === "zh-Hans" ? "zh-CN" : lang === "vi" ? "vi-VN" : accent === "UK" ? "en-GB" : "en-US");

/** Câu đang được đọc, để nhân vật nhép miệng theo. */
export type Speaking = { text: string; rate: number; from: number; audio?: HTMLAudioElement; word?: { at: number; t: number } };
let speaking: Speaking | null = null;
const watchers = new Set<() => void>();
export const getSpeaking = () => speaking;
export function onSpeaking(cb: () => void) {
  watchers.add(cb);
  return () => {
    watchers.delete(cb);
  };
}
function mark(next: Speaking | null) {
  if (speaking === next) return;
  speaking = next;
  watchers.forEach((w) => w());
}
/** Chỉ hạ cờ của đúng câu đó: câu cũ báo kết thúc muộn không được tắt câu mới. */
const unmark = (it: Speaking) => speaking === it && mark(null);

export function stopSpeaking() {
  mark(null);
  current?.pause();
  current = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

export type Voice = {
  gender?: string | null;
  pitch?: number;
  onStart?: () => void;
  /** Vị trí chữ vừa đọc tới, chỉ có khi trình duyệt tự đọc. */
  onWord?: (at: number) => void;
};
// Trình duyệt không cho biết giọng nam hay nữ, chỉ đoán được theo tên giọng của Windows, macOS, Edge và Chrome
const MEN = /\b(male|david|mark|guy|christopher|eric|roger|steffan|andrew|brian|ryan|thomas|george|alex|daniel|fred|aaron|arthur|oliver|reed|rocko|eddy|kangkang|yunxi|yunyang|yunjian|yunxia|li-mu)\b/i;
function pickVoice(tag: string, gender?: string | null) {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-") === tag);
  if (!gender) return all[0];
  const man = gender.toUpperCase() === "MALE";
  return all.find((v) => MEN.test(v.name) === man) ?? all[0];
}

function tts(text: string, lang: Lang, rate: number, onEnd?: () => void, v: Voice = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return onEnd?.();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = bcp(lang);
  u.rate = rate;
  if (v.pitch) u.pitch = v.pitch;
  const voice = pickVoice(u.lang, v.gender);
  if (voice) u.voice = voice;
  const it: Speaking = { text, rate, from: 0 };
  const end = () => {
    unmark(it);
    onEnd?.();
  };
  u.onstart = () => {
    it.from = performance.now();
    mark(it);
    v.onStart?.();
  };
  u.onboundary = (e) => {
    it.word = { at: e.charIndex, t: performance.now() };
    v.onWord?.(e.charIndex);
  };
  u.onend = end;
  u.onerror = end;
  window.speechSynthesis.speak(u);
}

/** Phát tệp ghi âm nếu có, không thì đọc bằng giọng của trình duyệt. */
export function speak(
  text: string | undefined,
  lang: Lang = "en",
  { url, rate = 1, onEnd, ...voice }: { url?: string; rate?: number; onEnd?: () => void } & Voice = {},
) {
  stopSpeaking();
  if (url) {
    const audio = new Audio(url);
    current = audio;
    audio.playbackRate = rate;
    const it: Speaking = { text: text ?? "", rate, from: 0, audio };
    audio.onplaying = () => current === audio && mark(it);
    audio.onended = () => {
      unmark(it);
      onEnd?.();
    };
    const fallback = () => {
      if (current !== audio) return;
      current = null;
      if (text) tts(text, lang, rate, onEnd, voice);
      else onEnd?.();
    };
    audio.onerror = fallback;
    audio.play().catch((e: unknown) => {
      // Trình duyệt chặn tự phát thì im lặng, người học bấm nút loa để nghe
      if ((e as { name?: string })?.name === "NotAllowedError") onEnd?.();
      else if ((e as { name?: string })?.name !== "AbortError") fallback();
    });
    return;
  }
  if (text) tts(text, lang, rate, onEnd, voice);
}
