import { ArenaMatchPage } from "@/components/league/Match";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trận đấu" };

export default async function Page({ params }: { params: Promise<{ matchId: string }> }) {
  return <ArenaMatchPage id={(await params).matchId} />;
}
