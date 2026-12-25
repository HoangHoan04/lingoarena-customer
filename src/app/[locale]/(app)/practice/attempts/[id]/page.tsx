import { ExamResult } from "@/components/exam2/Result";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kết quả bài thi" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ExamResult id={(await params).id} />;
}
