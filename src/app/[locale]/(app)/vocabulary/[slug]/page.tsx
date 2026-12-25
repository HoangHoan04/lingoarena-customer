import { DeckView } from "@/components/vocab/Deck";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bộ thẻ" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <DeckView id={(await params).slug} />;
}
