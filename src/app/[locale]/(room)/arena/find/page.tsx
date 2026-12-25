import { ArenaFind } from "@/components/league/Match";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Tìm đối thủ" };

export default function Page() {
  return (
    <Suspense>
      <ArenaFind />
    </Suspense>
  );
}
