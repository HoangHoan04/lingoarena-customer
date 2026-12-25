import { AiChat } from "@/components/talk/Ai";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nhắn tin với AI" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <AiChat id={(await params).id} />;
}
