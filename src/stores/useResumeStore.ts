import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Resume = { key: string; title: string; desc: string; href: string; at: number };

/** Việc luyện tập đang dở trên máy này, dùng cho thẻ “Đang làm dở” ở trang Luyện tập. */
export const useResumeStore = create<{
  items: Resume[];
  put: (r: Omit<Resume, "at">) => void;
  drop: (key: string) => void;
}>()(
  persist(
    (set) => ({
      items: [],
      put: (r) => set((s) => ({ items: [{ ...r, at: Date.now() }, ...s.items.filter((x) => x.key !== r.key)].slice(0, 5) })),
      drop: (key) => set((s) => ({ items: s.items.filter((x) => x.key !== key) })),
    }),
    { name: "la-resume" },
  ),
);
