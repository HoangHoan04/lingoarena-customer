import { GamesHub } from "@/components/vocabulary/games";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Trò chơi" };

export default function Page() {
  return (
    <Suspense>
      <GamesHub />
    </Suspense>
  );
}
