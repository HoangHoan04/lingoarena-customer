import { GamePlay } from "@/components/vocabulary/games";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Trò chơi" };

export default async function Page({ params }: { params: Promise<{ gameId: string }> }) {
  return (
    <Suspense>
      <GamePlay id={(await params).gameId} />
    </Suspense>
  );
}
