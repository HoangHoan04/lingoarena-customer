import { HanziView } from "@/components/vocab/HanziPage";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Chữ Hán" };

export default function Page() {
  return (
    <Suspense>
      <HanziView />
    </Suspense>
  );
}
