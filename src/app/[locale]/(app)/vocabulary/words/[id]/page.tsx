import { WordView } from "@/components/vocab/Word";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chi tiết từ" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <WordView id={(await params).id} />;
}
