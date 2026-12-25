import { ExamHistory } from "@/components/exam2/Hub";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Lịch sử làm bài" };

export default function Page() {
  return <ExamHistory />;
}
