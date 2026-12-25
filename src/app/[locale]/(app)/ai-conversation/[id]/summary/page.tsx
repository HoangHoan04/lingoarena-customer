import { AiSummary } from "@/components/talk/Ai";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tổng kết cuộc nói chuyện" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <AiSummary id={(await params).id} />;
}
