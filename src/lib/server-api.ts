import "server-only";
import { resolveApiBaseUrl } from "./auth";

const BASE = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/** Giữ dữ liệu trang công khai một giờ, để máy tìm kiếm quét nhiều trang vẫn không dồn việc cho API. */
export const FRESH = 3600;

async function request<T>(path: string, body?: object): Promise<T | null> {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    // API đếm lượt gọi theo thiết bị; mỗi địa chỉ một mã để máy chủ web không bị tính chung một người
    headers: { "Content-Type": "application/json", "x-lang": "vi", tokenid: `ssr:${path}` },
    body: body ? JSON.stringify(body) : undefined,
    next: { revalidate: FRESH },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`API ${res.status} ${path}`);
  return (await res.json()) as T;
}

/** Đọc một mục. null là không có mục đó; lỗi máy chủ thì ném ra để trang trả 500, không bị ghi nhận là đã xóa. */
export const serverGet = async <T>(path: string) => {
  const body = await request<{ data: T } | T>(path);
  return body && typeof body === "object" && "data" in body ? body.data : (body as T | null);
};
export const serverPage = async <T>(path: string, take: number, where: object = {}) => {
  const body = await request<{ data: T[]; total: number }>(path, { skip: 0, take, where });
  return { data: body?.data ?? [], total: Number(body?.total ?? 0) };
};
/** Trang danh sách vẫn mở được khi API lỗi: trình duyệt sẽ tự tải lại phần thiếu. */
export const orNull = <T>(p: Promise<T>) => p.catch(() => null);
