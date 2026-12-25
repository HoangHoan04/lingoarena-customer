import { PronRun } from "@/components/pron/Run";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Luyện phát âm" };

export default function Page() {
  return (
    <Suspense>
      <PronRun />
    </Suspense>
  );
}
