import { ExamRoom } from "@/components/exam2/Room";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Phòng thi" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ExamRoom id={(await params).id} />;
}
