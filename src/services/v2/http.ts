import apiService from "../api.service";
import type { Page } from "@/types/v2";

type Params = Record<string, string | number | boolean | undefined | null>;

/** API trả `{ data, total?, message? }`. Hàm này lấy đúng phần `data`, kể cả khi là null. */
function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in body) return (body as { data: T }).data;
  return body as T;
}

export const http = {
  get: async <T>(url: string, params?: Params) => unwrap<T>((await apiService.get(url, { params })).data),
  post: async <T>(url: string, body: unknown = {}) => unwrap<T>((await apiService.post(url, body)).data),
  put: async <T>(url: string, body: unknown = {}) => unwrap<T>((await apiService.put(url, body)).data),
  del: async <T>(url: string, body?: unknown) =>
    unwrap<T>((await apiService.delete(url, body ? { data: body } : undefined)).data),
  /** Trả nguyên thân phản hồi, dùng khi cần `total` hoặc trường kèm theo. */
  page: async <T, X = object>(url: string, skip = 0, take = 20, where: object = {}) => {
    const body = (await apiService.post(url, { skip, take, where })).data as Page<T> & X;
    return { ...body, data: body?.data ?? [], total: Number(body?.total ?? 0) };
  },
};

/** Mã lỗi máy đọc được, ví dụ QUOTA_EXCEEDED. */
export function errorCode(error: unknown): string | undefined {
  const d = (error as { response?: { data?: { errors?: { code?: string }; code?: string } } } | null)?.response?.data;
  return d?.errors?.code ?? d?.code;
}
