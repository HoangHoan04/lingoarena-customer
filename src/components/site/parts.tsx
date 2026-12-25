import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Section({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("px-5 sm:px-10 py-12 sm:py-16", className)}>
      <div className="max-w-300 w-full mx-auto flex flex-col gap-8">{children}</div>
    </section>
  );
}

export function BigTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("font-heading tracking-[-0.01em] text-balance text-[28px] sm:text-[38px] font-extrabold leading-[1.15]", className)}>{children}</h2>;
}
