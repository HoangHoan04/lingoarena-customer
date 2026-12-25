import { H1, IconBtn, P } from "@/components/kit";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/** Đầu trang: nút quay lại, tiêu đề, mô tả ngắn và các nút bên phải. */
export function PageHead({
  back,
  backLabel = "Quay lại",
  over,
  title,
  desc,
  actions,
  className,
}: {
  back?: string;
  backLabel?: string;
  over?: ReactNode;
  title: ReactNode;
  desc?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center flex-wrap justify-between gap-4", className)}>
      <div className="flex items-center gap-3.5 items-start min-w-0 flex-[1_1_280px]">
        {back && <IconBtn icon={ArrowLeft} label={backLabel} href={back} outlined />}
        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          {over && <span className="text-sm text-ink-3">{over}</span>}
          <H1>{title}</H1>
          {desc && <P className="text-base max-w-180">{desc}</P>}
        </div>
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/** Hai cột: nội dung chính rộng, cột phụ hẹp; xếp dọc trên màn nhỏ. */
export function TwoCol({ children, side, sideFirst, className }: { children: ReactNode; side: ReactNode; /** Trên điện thoại đưa cột phụ lên trước. */ sideFirst?: boolean; className?: string }) {
  return (
    <div className={cn("grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]", className)}>
      <div className="flex flex-col gap-6 min-w-0">{children}</div>
      <aside className={cn("flex flex-col gap-4 xl:gap-6 min-w-0", sideFirst && "order-first xl:order-none")}>{side}</aside>
    </div>
  );
}
