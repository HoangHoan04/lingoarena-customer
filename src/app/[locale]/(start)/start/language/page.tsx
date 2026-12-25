import { LanguageStep } from "@/components/start/steps";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Chọn ngôn ngữ" };

export default function Page() {
  return (
    <Suspense>
      <LanguageStep />
    </Suspense>
  );
}
