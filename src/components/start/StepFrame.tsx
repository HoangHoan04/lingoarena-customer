"use client";

import { IconBtn, RouteLine } from "@/components/kit";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/** Khung một bước: điện thoại chiếm cả màn hình, máy tính thành thẻ giữa trang. */
export function StepFrame({
  i,
  total = 6,
  back,
  title,
  desc,
  children,
  foot,
}: {
  i: number;
  total?: number;
  back?: string;
  title: ReactNode;
  desc?: ReactNode;
  children: ReactNode;
  foot: ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-dvh bg-surface sm:bg-ground text-ink sm:justify-center sm:py-8">
      <div className="flex flex-col min-w-0 flex-1 sm:flex-none w-full sm:max-w-[480px] mx-auto bg-surface sm:rounded-[28px] sm:border border-line-2 sm:min-h-[720px]">
        <header className="flex items-center gap-3 px-4 pt-3.5 sm:pt-5">
          {back ? <IconBtn icon={ArrowLeft} label="Quay lại" href={back} /> : <span className="w-11 flex-none" />}
          <div className="min-w-0 flex-1 px-1">
            <RouteLine total={total} current={i} />
          </div>
          <span className="text-[13px] text-ink-3 font-semibold w-10 text-right">
            {i + 1}/{total}
          </span>
        </header>
        <main className="flex flex-col gap-5 px-5 sm:px-8 pt-5 min-w-0 flex-1">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-extrabold leading-[1.18]">{title}</h1>
            {desc && <p className="text-[15px] leading-[1.6] text-ink-2">{desc}</p>}
          </div>
          {children}
        </main>
        <footer className="sticky bottom-0 sm:static bg-surface sm:rounded-b-[28px] p-5 sm:px-8 flex flex-col gap-2">{foot}</footer>
      </div>
    </div>
  );
}

export function OptionCard({
  on,
  lead,
  title,
  desc,
  right,
  onClick,
}: {
  on: boolean;
  lead: ReactNode;
  title?: ReactNode;
  desc?: ReactNode;
  right?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} className={cn("flex items-center gap-3.5 p-4 rounded-[16px] text-left text-ink w-full", on ? "bg-brand-soft border-2 border-brand" : "bg-surface border border-line hover:bg-ground")}>
      {lead}
      <span className="flex flex-col gap-0.75 min-w-0 flex-1">
        {title && <span className="text-base font-semibold leading-[1.35]">{title}</span>}
        {desc && <span className="text-[13px] text-ink-2 leading-[1.45]">{desc}</span>}
      </span>
      {right}
    </button>
  );
}
