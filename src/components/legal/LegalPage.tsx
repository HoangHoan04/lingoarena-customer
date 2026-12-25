import { H2 } from "@/components/kit";
import { LEGAL_UPDATED_AT } from "@/lib/site";
import type { ReactNode } from "react";

export interface LegalSection {
  title: string;
  body: ReactNode;
}

/** Khung chung cho trang Điều khoản, Quyền riêng tư, Quy chế: mục lục bên trái, nội dung bên phải. */
export default function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro?: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <div className="grid lg:grid-cols-[240px_minmax(0,760px)] items-start gap-8 lg:gap-14 px-5 sm:px-10 py-10 sm:py-14 max-w-300 w-full mx-auto">
      <nav aria-label="Mục lục" className="lg:sticky lg:top-28 flex flex-col gap-0.5">
        <span className="text-sm font-semibold pb-2">Mục lục</span>
        {sections.map((s, i) => (
          <a key={s.title} href={`#muc-${i + 1}`} className="flex items-center min-h-10 text-sm leading-[1.45] no-underline text-ink-2 hover:text-brand">
            {i + 1}. {s.title}
          </a>
        ))}
      </nav>
      <article className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[32px] sm:text-[40px] font-extrabold leading-[1.15]">{title}</h1>
          {intro && <div className="text-[17px] leading-[1.6] text-ink-2">{intro}</div>}
          <span className="text-sm text-ink-3">Cập nhật lần cuối: {LEGAL_UPDATED_AT}</span>
        </div>
        {sections.map((s, i) => (
          <section key={s.title} id={`muc-${i + 1}`} className="flex flex-col gap-2.5 scroll-mt-28">
            <H2>
              {i + 1}. {s.title}
            </H2>
            <div className="flex flex-col gap-2.5 text-base leading-[1.6] text-ink-2 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2">
              {s.body}
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}
