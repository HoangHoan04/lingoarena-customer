import { GradedStory } from "@/components/reading/Graded";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Đọc truyện" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <GradedStory id={(await params).id} />;
}
