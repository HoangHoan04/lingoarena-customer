import { SpeakingRoomView } from "@/components/speaking/LiveRoom";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trong phòng nói" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <SpeakingRoomView id={(await params).id} />;
}
