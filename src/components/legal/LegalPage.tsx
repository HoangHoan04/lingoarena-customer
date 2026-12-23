import { LEGAL_UPDATED_AT } from "@/lib/site";
import type { ReactNode } from "react";

export interface LegalSection {
  title: string;
  body: ReactNode;
}

/** Khung chung cho trang Điều khoản, Quyền riêng tư, Quy chế, Giới thiệu. */
export default function LegalPage({
  title,
  intro,
  sections,
  showUpdatedAt = true,
}: {
  title: string;
  intro?: ReactNode;
  sections: LegalSection[];
  showUpdatedAt?: boolean;
}) {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-foreground">
      <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{title}</h1>
      {showUpdatedAt && <p className="text-sm text-muted-foreground mt-2">Cập nhật lần cuối: {LEGAL_UPDATED_AT}</p>}
      {intro && <div className="mt-6 text-base leading-7 text-muted-foreground">{intro}</div>}
      <div className="mt-8 space-y-8">
        {sections.map((section, index) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-xl font-bold">
              {index + 1}. {section.title}
            </h2>
            <div className="space-y-3 text-[15px] leading-7 text-muted-foreground [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_strong]:text-foreground">
              {section.body}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
