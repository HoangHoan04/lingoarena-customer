import { SpeakingLobby } from "@/components/speaking/Lobby";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Phòng nói" };

export default function Page() {
  return (
    <Suspense>
      <SpeakingLobby />
    </Suspense>
  );
}
