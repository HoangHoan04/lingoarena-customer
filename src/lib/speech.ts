import type { Lang } from "@/types/v2";

let current: HTMLAudioElement | null = null;
let accent: "US" | "UK" = "US";

/** Giọng Anh – Mỹ hoặc Anh – Anh theo cài đặt của người học. */
export const setAccent = (a: "US" | "UK") => {
  accent = a;
};

const bcp = (lang: Lang) => (lang === "zh-Hans" ? "zh-CN" : lang === "vi" ? "vi-VN" : accent === "UK" ? "en-GB" : "en-US");

export function stopSpeaking() {
  current?.pause();
  current = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

function tts(text: string, lang: Lang, rate: number, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return onEnd?.();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = bcp(lang);
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === u.lang);
  if (voice) u.voice = voice;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

/** Phát tệp ghi âm nếu có, không thì đọc bằng giọng của trình duyệt. */
export function speak(
  text: string | undefined,
  lang: Lang = "en",
  { url, rate = 1, onEnd }: { url?: string; rate?: number; onEnd?: () => void } = {},
) {
  stopSpeaking();
  if (url) {
    const audio = new Audio(url);
    current = audio;
    audio.playbackRate = rate;
    audio.onended = () => onEnd?.();
    const fallback = () => {
      if (current !== audio) return;
      current = null;
      if (text) tts(text, lang, rate, onEnd);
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
  if (text) tts(text, lang, rate, onEnd);
}
