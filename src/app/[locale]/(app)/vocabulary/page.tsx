import { DecksView } from "@/components/vocab/Decks";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bộ thẻ từ vựng" };

export default function Page() {
  return <DecksView />;
}
