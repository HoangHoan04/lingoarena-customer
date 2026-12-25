import { TranslatePage } from "@/components/assistant/Translate";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Dịch" };

export default function Page() {
  return (
    <Suspense>
      <TranslatePage />
    </Suspense>
  );
}
