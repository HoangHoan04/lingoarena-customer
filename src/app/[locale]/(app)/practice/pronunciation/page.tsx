import { PronOverview } from "@/components/pron/Overview";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Phát âm" };

export default function Page() {
  return (
    <Suspense>
      <PronOverview />
    </Suspense>
  );
}
