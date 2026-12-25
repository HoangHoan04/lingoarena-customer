import { ArenaLobby } from "@/components/league/Arena";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Đấu trường 1v1" };

export default function Page() {
  return (
    <Suspense>
      <ArenaLobby />
    </Suspense>
  );
}
