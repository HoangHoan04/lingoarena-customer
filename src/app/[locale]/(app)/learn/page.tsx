import { LearnView } from "@/components/learn/LearnView";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Học" };

export default function Page() {
  return (
    <Suspense>
      <LearnView />
    </Suspense>
  );
}
