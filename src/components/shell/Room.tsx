import { IconBtn } from "@/components/kit";
import { cn } from "@/lib/utils";
import { Timer, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Phòng làm bài toàn màn hình: thanh trên có nút thoát, tên bài và đồng hồ. */
export function Room({
  title,
  desc,
  back,
  onExit,
  exitIcon = X,
  exitLabel = "Thoát",
  mid,
  time,
  timeHot,
  actions,
  foot,
  children,
  className,
  mainClassName,
}: {
  title: ReactNode;
  desc?: ReactNode;
  back?: string;
  onExit?: () => void;
  exitIcon?: LucideIcon;
  exitLabel?: string;
  mid?: ReactNode;
  time?: ReactNode;
  timeHot?: boolean;
  actions?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
  className?: string;
  mainClassName?: string;
}) {
  return (
    <div className={cn("flex flex-col min-h-dvh bg-ground text-ink", className)}>
      <header className="sticky top-0 z-30 flex items-center flex-wrap gap-2 sm:gap-3.5 px-3 sm:px-6 min-h-16 py-2 bg-surface border-b border-line-2">
        <IconBtn icon={exitIcon} label={exitLabel} href={onExit ? undefined : back} onClick={onExit} />
        <div className="flex flex-col gap-0.5 min-w-0 flex-1 min-w-30">
          <span className="text-[15px] sm:text-base font-bold truncate">{title}</span>
          {desc && <span className="text-[13px] text-ink-3 truncate">{desc}</span>}
        </div>
        {mid}
        {time != null && (
          <span
            role="timer"
            className={cn("flex items-center gap-2 h-11 px-3.5 rounded-[12px] font-bold text-lg tabular-nums", timeHot ? "bg-bad-soft text-bad" : "bg-line-2")}
          >
            <Timer size={20} aria-hidden />
            {time}
          </span>
        )}
        {actions}
      </header>
      <main className={cn("flex flex-col min-w-0 flex-1", mainClassName)}>{children}</main>
      {foot && (
        <footer className="sticky bottom-0 z-20 flex items-center flex-wrap gap-2.5 px-4 sm:px-6 py-3 bg-surface border-t border-line-2">{foot}</footer>
      )}
    </div>
  );
}

/** Khung giữa màn hình cho bài làm một cột. */
export function Stage({ children, className, width = 640 }: { children: ReactNode; className?: string; width?: number }) {
  return (
    <div className={cn("flex flex-col gap-6 w-full mx-auto px-4 py-6 sm:py-10 min-w-0 flex-1", className)} style={{ maxWidth: width }}>
      {children}
    </div>
  );
}
