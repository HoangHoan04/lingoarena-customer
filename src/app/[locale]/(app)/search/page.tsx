import { SearchPage } from "@/components/shell/SearchPage";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Tìm kiếm" };

export default function Page() {
  return (
    <Suspense>
      <SearchPage />
    </Suspense>
  );
}
