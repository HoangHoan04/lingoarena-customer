import { AuthSessionUser } from "@/lib/auth";
import { createStore, useStore } from "zustand";

interface AuthState {
  user: AuthSessionUser | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: AuthSessionUser, token: string, refreshToken?: string) => void;
  clearAuth: () => void;
  setLoading: (isLoading: boolean) => void;
}

function readStorageUser(): AuthSessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthSessionUser) : null;
  } catch {
    return null;
  }
}

const store = createStore<AuthState>()((set) => {
  const isClient = typeof window !== "undefined";
  const initialToken = isClient ? localStorage.getItem("token") : null;
  const initialRefreshToken = isClient ? localStorage.getItem("refreshToken") : null;
  const initialUser = readStorageUser();

  return {
    user: initialUser,
    token: initialToken,
    refreshToken: initialRefreshToken,
    isAuthenticated: !!(initialToken && initialUser?.id),
    isLoading: false,
    setAuth: (user, token, refreshToken) => {
      if (isClient) {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        if (refreshToken) {
          localStorage.setItem("refreshToken", refreshToken);
        }
        document.cookie = `token=${token}; path=/; max-age=86400; SameSite=Lax`;
      }
      set({
        user,
        token,
        refreshToken: refreshToken || null,
        isAuthenticated: true,
        isLoading: false,
      });
    },
    clearAuth: () => {
      if (isClient) {
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        document.cookie =
          "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      }
      set({
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    },
    setLoading: (isLoading) => set({ isLoading }),
  };
});

/** Trang dựng ở máy chủ luôn là khách. Lượt vẽ đầu ở trình duyệt phải giống vậy, nếu không React báo lệch. */
const guest: AuthState = { ...store.getInitialState(), user: null, token: null, refreshToken: null, isAuthenticated: false };
store.getInitialState = () => guest;

function useBound(): AuthState;
function useBound<T>(selector: (s: AuthState) => T): T;
function useBound<T>(selector?: (s: AuthState) => T) {
  return useStore(store, selector ?? ((s) => s as unknown as T));
}
export const useAuthStore = Object.assign(useBound, store);
