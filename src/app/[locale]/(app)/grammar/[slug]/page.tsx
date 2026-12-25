import { GrammarTopicView } from "@/components/grammar/Topic";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bài ngữ pháp" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <GrammarTopicView id={(await params).slug} />;
}
