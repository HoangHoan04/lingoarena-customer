import { GrammarQuiz } from "@/components/grammar/Topic";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bài tập ngữ pháp" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <GrammarQuiz id={(await params).slug} />;
}
