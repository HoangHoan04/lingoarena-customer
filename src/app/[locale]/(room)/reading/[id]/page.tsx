import { ReadingRoom } from "@/components/reading/Room";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Phòng đọc" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReadingRoom id={(await params).id} />;
}
