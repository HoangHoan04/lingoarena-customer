import { DictionaryView } from "@/components/vocab/Dictionary";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Từ điển" };

export default function Page() {
  return (
    <Suspense>
      <DictionaryView />
    </Suspense>
  );
}
