import { useAuthStore } from "@/stores/useAuthStore";
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { resolveApiBaseUrl } from "@/lib/auth";
import { resolveClientLang } from "@/lib/locale-text";

export const getDeviceId = () => {
  if (typeof window === "undefined") return "server-client";
  let deviceId = localStorage.getItem("device_token_id");
  if (!deviceId) {
    deviceId = "dev_" + Math.random().toString(36).substring(2, 12);
    localStorage.setItem("device_token_id", deviceId);
  }
  return deviceId;
};

const apiService = axios.create({
  baseURL: resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL),
  headers: {
    "Content-Type": "application/json",
  },
});

apiService.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token") || useAuthStore.getState().token;
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      if (config.headers) {
        config.headers["tokenid"] = getDeviceId();
        config.headers["x-lang"] = resolveClientLang();
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Tránh race condition khi nhiều request 401 cùng lúc
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

const handleLogoutOnExpiredSession = () => {
  useAuthStore.getState().clearAuth();

  if (typeof window !== "undefined") {
    const pathname = window.location.pathname;
    const PROTECTED_PATHS = [
      "/dashboard",
      "/path",
      "/arena",
      "/profile",
      "/classes",
      "/notifications",
      "/practice",
    ];
    const isProtected = PROTECTED_PATHS.some(
      (prefix) => pathname.includes(prefix),
    );

    if (isProtected && !pathname.includes("/login")) {
      window.location.href = `/login?redirect=${encodeURIComponent(pathname)}`;
    }
  }
};

apiService.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    const requestUrl = String(originalRequest?.url || "");
    const status = error.response?.status;

    const isLoginEndpoint = requestUrl.includes("/auth/login");
    const isRefreshEndpoint = requestUrl.includes("/auth/refresh-token");

    // Xử lý 401 Unauthorized
    if (status === 401 && !isLoginEndpoint) {
      if (isRefreshEndpoint) {
        // Refresh token đã hỏng hoặc hết hạn hoàn toàn
        handleLogoutOnExpiredSession();
        const customErr: any = new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        customErr.response = error.response;
        customErr.status = 401;
        return Promise.reject(customErr);
      }

      if (originalRequest && !originalRequest._retry) {
        originalRequest._retry = true;

        const storedRefreshToken =
          (typeof window !== "undefined"
            ? localStorage.getItem("refreshToken")
            : null) || useAuthStore.getState().refreshToken;

        if (!storedRefreshToken) {
          handleLogoutOnExpiredSession();
          const customErr: any = new Error("Chưa đăng nhập hoặc phiên đã hết hạn.");
          customErr.response = error.response;
          customErr.status = 401;
          return Promise.reject(customErr);
        }

        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((newToken) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              return apiService(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        isRefreshing = true;

        try {
          const rawBaseUrl = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
          const refreshRes = await axios.post(
            `${rawBaseUrl}/user/auth/refresh-token`,
            { refreshToken: storedRefreshToken },
            {
              headers: {
                "Content-Type": "application/json",
                tokenid: getDeviceId(),
              },
            },
          );

          const refreshData =
            refreshRes.data?.data || refreshRes.data;
          const newAccessToken = refreshData?.accessToken;
          const newRefreshToken =
            refreshData?.refreshToken || storedRefreshToken;

          if (!newAccessToken) {
            throw new Error("Không nhận được token mới từ máy chủ");
          }

          const currentUser = useAuthStore.getState().user;
          if (currentUser) {
            useAuthStore
              .getState()
              .setAuth(currentUser, newAccessToken, newRefreshToken);
          } else if (typeof window !== "undefined") {
            localStorage.setItem("token", newAccessToken);
            localStorage.setItem("refreshToken", newRefreshToken);
            document.cookie = `token=${newAccessToken}; path=/; max-age=86400; SameSite=Lax`;
          }

          processQueue(null, newAccessToken);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          return apiService(originalRequest);
        } catch (refreshErr) {
          processQueue(refreshErr, null);
          handleLogoutOnExpiredSession();
          const customErr: any = new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          customErr.response = error.response;
          customErr.status = 401;
          return Promise.reject(customErr);
        } finally {
          isRefreshing = false;
        }
      }
    }

    const errorMsg =
      (error.response?.data as any)?.message ||
      (error.response?.data as any)?.error ||
      error.message ||
      "Có lỗi xảy ra, vui lòng thử lại";

    const formattedError: any = new Error(
      Array.isArray(errorMsg) ? errorMsg.join(", ") : errorMsg,
    );
    formattedError.response = error.response;
    formattedError.status = error.response?.status;
    return Promise.reject(formattedError);
  },
);

export default apiService;
