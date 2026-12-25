import { learnApi, reviewApi } from "@/services/v2";

/** Phần xem được khi mất mạng: từ và mẹo của đơn vị đang học, thẻ đến hạn. Lưu trong trình duyệt. */
export type PackRow = { text: string; reading?: string; meaningVi: string; example?: string };
export type Pack = { id: string; kind: "unit" | "review"; title: string; rows: PackRow[]; at: number };
const KEY = "la-packs";
const AUTO = "la-packs-auto";
const EVENT = "la-packs";

export const readPacks = (): Pack[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as Pack[];
  } catch {
    return [];
  }
};
const write = (l: Pack[]) => {
  localStorage.setItem(KEY, JSON.stringify(l));
  window.dispatchEvent(new Event(EVENT));
};
export const onPacks = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
export const packsRaw = () => localStorage.getItem(KEY) ?? "";
export const packBytes = (p: Pack) => new Blob([JSON.stringify(p)]).size;
export const clearPacks = () => write([]);
export const autoOn = () => localStorage.getItem(AUTO) !== "off";
export const setAuto = (on: boolean) => localStorage.setItem(AUTO, on ? "on" : "off");

const keep = (p: Pack) => write([p, ...readPacks().filter((x) => x.id !== p.id)].slice(0, 12));

export async function saveUnit(id: string, title: string) {
  const t = await learnApi.tips(id);
  if (!t.words.length) throw new Error("Đơn vị này chưa có từ để lưu.");
  keep({ id, kind: "unit", title, rows: t.words.map((w) => ({ text: w.text, reading: w.reading, meaningVi: w.meaningVi })), at: Date.now() });
}
export async function saveDue() {
  const cards = await reviewApi.due({ limit: 100 });
  const seen = new Set<string>();
  const rows = cards
    .filter((c) => !seen.has(c.item.id) && seen.add(c.item.id))
    .map((c) => ({ text: c.item.text, reading: c.item.reading, meaningVi: c.item.meaningVi, example: c.item.examples?.[0]?.text }));
  if (rows.length) keep({ id: "due", kind: "review", title: `${rows.length} thẻ ôn`, rows, at: Date.now() });
}

/** Trên Wi-Fi (hoặc máy tính) thì tự lưu; trình duyệt không cho biết loại mạng thì coi như được. */
export const onWifi = () => {
  const c = (navigator as { connection?: { type?: string; saveData?: boolean } }).connection;
  return !c?.saveData && c?.type !== "cellular";
};
