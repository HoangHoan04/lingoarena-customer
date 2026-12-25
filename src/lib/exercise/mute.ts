/** Tạm ẩn câu nghe, câu nói trong một giờ. Lưu trên máy này. */
type Mute = { listening?: number; speaking?: number };
const KEY = "la-mute";
export const LISTENING = ["E06", "E07", "E14", "E15"];
export const SPEAKING = ["E10", "E11"];

export function readMute(): Mute {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || "{}") as Mute;
    const now = Date.now();
    return {
      listening: m.listening && m.listening > now ? m.listening : undefined,
      speaking: m.speaking && m.speaking > now ? m.speaking : undefined,
    };
  } catch {
    return {};
  }
}
export function saveMute(on: { listening: boolean; speaking: boolean }) {
  const until = Date.now() + 3600_000;
  const cur = readMute();
  localStorage.setItem(
    KEY,
    JSON.stringify({
      listening: on.listening ? (cur.listening ?? until) : undefined,
      speaking: on.speaking ? (cur.speaking ?? until) : undefined,
    }),
  );
}
