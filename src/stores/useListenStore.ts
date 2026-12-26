import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Difficulty = "easy" | "normal" | "hard";
type S = {
  level: Difficulty;
  autoReveal: boolean;
  showVocab: boolean;
  twice: boolean;
  sounds: boolean;
  set: (p: Partial<Omit<S, "set">>) => void;
};
/** Cài đặt nghe của khách chưa đăng nhập. Người học đã đăng nhập dùng useListenSettings. */
export const useListenStore = create<S>()(
  persist((set) => ({ level: "normal", autoReveal: true, showVocab: true, twice: false, sounds: true, set: (p) => set(p) }), { name: "la-listen" }),
);
