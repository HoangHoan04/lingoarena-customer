import { WritingRoom } from "@/components/writing/Room";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Phòng viết" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <WritingRoom id={(await params).id} />;
}
