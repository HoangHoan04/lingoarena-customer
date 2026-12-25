import { ExamReview } from "@/components/exam2/Result";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Xem lại bài thi" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ExamReview id={(await params).id} />;
}
