"use client";

import { appApi, learnApi, meApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { Settings, SettingsPatch } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const qk = {
  config: ["app-config"] as const,
  home: ["learn", "home"] as const,
  path: (courseId?: string) => ["learn", "path", courseId ?? "active"] as const,
  myCourses: ["learn", "my-courses"] as const,
  settings: ["settings"] as const,
  review: ["review", "summary"] as const,
};

export function useAppConfig() {
  return useQuery({ queryKey: qk.config, queryFn: appApi.config, staleTime: 5 * 60_000, retry: false });
}

/** Thanh trên và cột phải: chuỗi ngày, đá quý, mục tiêu, nhiệm vụ, giải đấu. */
export function useHome() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  return useQuery({ queryKey: qk.home, queryFn: learnApi.home, enabled: authed, staleTime: 30_000 });
}

export function useMyCourses() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  return useQuery({ queryKey: qk.myCourses, queryFn: learnApi.myCourses, enabled: authed });
}

export const DEFAULT_SETTINGS: Settings = {
  learning: {
    dailyGoalXp: 20,
    soundEffects: true,
    autoPlayAudio: true,
    listeningEnabled: true,
    speakingEnabled: true,
    haptics: true,
    pinyinMode: "ALWAYS",
    script: "SIMPLIFIED",
    accent: "US",
  },
  listening: { level: "normal", autoReveal: true, showVocab: true, twice: false, sounds: true },
  display: { theme: "SYSTEM", fontSize: "M", uiLanguage: "vi", reduceMotion: false },
  reminder: { enabled: false, time: "20:30", channels: { push: false, email: false } },
  privacy: {
    showInLeague: true,
    discoverable: true,
    shareActivity: true,
    publicLeaderboard: true,
    voiceConsent: false,
    keepRecordings: false,
    allowVoiceImprovement: false,
  },
};

export function mergeSettings(base: Settings, patch?: SettingsPatch | null): Settings {
  return {
    learning: { ...base.learning, ...patch?.learning },
    listening: { ...base.listening, ...patch?.listening },
    display: { ...base.display, ...patch?.display },
    reminder: {
      ...base.reminder,
      ...patch?.reminder,
      channels: { ...base.reminder.channels, ...patch?.reminder?.channels },
    },
    privacy: { ...base.privacy, ...patch?.privacy },
  };
}

/** Cài đặt của người học, luôn có giá trị dùng được kể cả khi chưa tải xong. */
export function useSettings() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: qk.settings,
    queryFn: meApi.settings,
    enabled: authed,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const settings = mergeSettings(DEFAULT_SETTINGS, query.data);
  const save = useMutation({
    mutationFn: (patch: SettingsPatch) => meApi.saveSettings(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.settings });
      const prev = qc.getQueryData<Settings>(qk.settings);
      qc.setQueryData(qk.settings, mergeSettings(prev ?? settings, patch));
      return { prev };
    },
    onError: (_e, _p, ctx) => qc.setQueryData(qk.settings, ctx?.prev),
  });
  return { settings, query, save };
}
