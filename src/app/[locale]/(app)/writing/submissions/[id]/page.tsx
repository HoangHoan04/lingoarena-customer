import { WritingResult } from "@/components/writing/Result";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kết quả bài viết" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <WritingResult id={(await params).id} />;
}
