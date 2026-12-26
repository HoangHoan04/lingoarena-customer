import { useSettings } from "@/hooks/useLearn";
import { useAuthStore } from "@/stores/useAuthStore";
import { useListenStore } from "@/stores/useListenStore";
import type { ListeningSettings } from "@/types/v2";

/** Cài đặt nghe: lưu theo tài khoản, khách chưa đăng nhập thì lưu trên máy. */
export function useListenSettings(): ListeningSettings & { set: (patch: Partial<ListeningSettings>) => void } {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const local = useListenStore();
  const { settings, save } = useSettings();
  return authed ? { ...settings.listening, set: (listening) => save.mutate({ listening }) } : local;
}
