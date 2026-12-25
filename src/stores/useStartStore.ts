import type { LearnGoal, PlacementResult } from "@/types/v2";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Các lựa chọn khi mới bắt đầu. Giữ trên máy cho tới khi có tài khoản. */
type StartState = {
  lang: "en" | "zh-Hans";
  goal: LearnGoal;
  examCode?: string;
  dailyGoalXp: 10 | 20 | 30 | 50;
  reminder: { enabled: boolean; time: string; push: boolean; email: boolean };
  level: "NEW" | "SOME";
  noListening: boolean;
  courseId?: string;
  placement?: { id: string; result: PlacementResult };
  set: (p: Partial<Omit<StartState, "set">>) => void;
};

export const useStartStore = create<StartState>()(
  persist(
    (set) => ({
      lang: "en",
      goal: "EXAM",
      dailyGoalXp: 20,
      reminder: { enabled: false, time: "20:30", push: true, email: false },
      level: "SOME",
      noListening: false,
      set: (p) => set(p),
    }),
    { name: "la-start", skipHydration: false },
  ),
);
