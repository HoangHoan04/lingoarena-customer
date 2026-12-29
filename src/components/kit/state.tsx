"use client";

import { Buddy, type Mood } from "@/components/cast/Buddy";
import { usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import { CircleX, CloudOff, Inbox, LoaderCircle, Lock, LogIn, Search, SearchX, WifiOff, type LucideIcon } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { Btn } from "./button";
import { IconTile, type Tone } from "./display";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse bg-line-2 rounded-[12px]", className)} />;
}

/** Đang tải: Nghé đi bộ chờ cùng. `small` cho chỗ hẹp như tấm trượt, khung trò chuyện. */
export function Loading({ label = "Đang tải", className, small }: { label?: string; className?: string; small?: boolean }) {
  if (!small)
    return (
      <div role="status" className={cn("flex flex-col items-center justify-center gap-3 py-10 text-ink-3 text-[15px]", className)}>
        <Buddy who="nghe" mood="di" loop size={92} fallback={<LoaderCircle className="animate-spin" size={24} />} />
        {label}
      </div>
    );
  return (
    <div role="status" className={cn("flex items-center justify-center gap-2.5 py-12 text-ink-3 text-[15px]", className)}>
      <LoaderCircle className="animate-spin" size={20} aria-hidden />
      {label}
    </div>
  );
}

export function SkeletonList({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Đang tải" className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-19 rounded-[20px]" />
      ))}
    </div>
  );
}

// Nghé làm việc hợp với từng màn trống thay cho biểu tượng xám
const MOODS = new Map<LucideIcon, Mood>([
  [Inbox, "ngu"],
  [Search, "nghi"],
  [SearchX, "nghi"],
  [CloudOff, "buon"],
  [WifiOff, "buon"],
  [CircleX, "buon"],
  [Lock, "nghi"],
  [LogIn, "chao"],
]);

export function Empty({
  icon = Inbox,
  tone = "brand",
  mood,
  title,
  children,
  action,
  className,
}: {
  icon?: LucideIcon;
  tone?: Tone;
  /** Nghé đang làm gì, để trống thì suy từ biểu tượng. */
  mood?: Mood;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center text-center gap-3.5 px-5 py-12", className)}>
      <span className="relative pb-1">
        <Buddy who="nghe" mood={mood ?? MOODS.get(icon) ?? (tone === "bad" ? "buon" : "dung")} size={124} />
        <span className="absolute -right-3 bottom-0 rounded-[14px] border-3 border-ground bg-ground">
          <IconTile icon={icon} tone={tone} size={36} />
        </span>
      </span>
      <h2 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold leading-[1.25]">{title}</h2>
      {children && <p className="text-[15px] leading-[1.6] text-ink-2 text-pretty max-w-110">{children}</p>}
      {action && <div className="flex items-center flex-wrap justify-center gap-2.5 pt-1">{action}</div>}
    </div>
  );
}

export function errorMessage(error: unknown, fallback = "Có lỗi khi tải dữ liệu. Bạn thử lại nhé.") {
  const e = error as { response?: { data?: { message?: string | string[] } }; message?: string } | null;
  const m = e?.response?.data?.message;
  if (Array.isArray(m)) return m.join(", ");
  // Lời báo của bộ kiểm tra dữ liệu viết bằng tiếng Anh, không giúp gì cho người học
  if (m && !/^(validation failed|cannot (get|post|put|delete)|internal server)/i.test(m)) return m;
  if (m) return fallback;
  if (e?.message === "Network Error") return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  return e?.message || fallback;
}

/** Máy chủ chưa có chức năng này (API 2.0 chưa bật). */
export function isNotReady(error: unknown) {
  const s =
    (error as { status?: number; response?: { status?: number } } | null)?.status ??
    (error as { response?: { status?: number } } | null)?.response?.status;
  return s === 404 || s === 501;
}

export function ErrorState({
  error,
  onRetry,
  title = "Chưa tải được",
  className,
}: {
  error?: unknown;
  onRetry?: () => void;
  title?: string;
  className?: string;
}) {
  return (
    <Empty
      icon={CloudOff}
      tone="bad"
      title={title}
      className={className}
      action={onRetry && <Btn onClick={onRetry}>Thử lại</Btn>}
    >
      {errorMessage(error)}
    </Empty>
  );
}

const noop = () => () => {};
/** false khi dựng ở máy chủ và lần vẽ đầu, true sau đó. Tránh lệch hydrate. */
export function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Chặn phần cần đăng nhập, mời khách đăng nhập rồi quay lại đúng trang. */
export function GuestGate({ children, title = "Đăng nhập để tiếp tục" }: { children: ReactNode; title?: string }) {
  const mounted = useMounted();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const pathname = usePathname();
  if (!mounted) return <Loading />;
  if (!authed)
    return (
      <Empty
        icon={LogIn}
        title={title}
        action={
          <>
            <Btn href={`/login?redirect=${encodeURIComponent(pathname)}`}>Đăng nhập</Btn>
            <Btn kind="sec" href="/start/language">
              Học miễn phí
            </Btn>
          </>
        }
      >
        Tiến độ, lịch ôn và chuỗi ngày được lưu theo tài khoản của bạn.
      </Empty>
    );
  return <>{children}</>;
}
