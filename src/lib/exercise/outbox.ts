/** Hàng chờ các bài làm xong lúc mất mạng, tự gửi khi có mạng lại. */
import { sessionApi } from "@/services/v2";
import type { AnswerEvent, SessionResult } from "@/types/v2";

type Item = { sessionId: string; durationMs: number; events: AnswerEvent[]; at: number };
const KEY = "la-outbox";

const read = (): Item[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as Item[];
  } catch {
    return [];
  }
};
const write = (l: Item[]) => (l.length ? localStorage.setItem(KEY, JSON.stringify(l)) : localStorage.removeItem(KEY));

export function queueFinish(item: Omit<Item, "at">) {
  write([...read().filter((x) => x.sessionId !== item.sessionId), { ...item, at: Date.now() }]);
}
/** Bỏ khỏi hàng chờ khi máy chủ đã nhận. */
export const dropFinish = (sessionId: string) => write(read().filter((x) => x.sessionId !== sessionId));
export const outboxSize = () => (typeof window === "undefined" ? 0 : read().length);

let running = false;
export async function flushOutbox(): Promise<SessionResult[]> {
  if (running || !read().length || !navigator.onLine) return [];
  running = true;
  const done: SessionResult[] = [];
  try {
    for (const it of read()) {
      try {
        done.push(await sessionApi.complete(it.sessionId, { durationMs: it.durationMs, events: it.events }));
        write(read().filter((x) => x.sessionId !== it.sessionId));
      } catch (e) {
        const status = (e as { response?: { status?: number } })?.response?.status;
        // Máy chủ từ chối hẳn (phiên hết hạn) thì bỏ, còn lỗi mạng thì giữ lại
        if (status && status >= 400 && status < 500 && status !== 401 && status !== 429)
          write(read().filter((x) => x.sessionId !== it.sessionId));
        else break;
      }
    }
  } finally {
    running = false;
  }
  return done;
}
