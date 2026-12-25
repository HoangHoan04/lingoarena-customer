import { ExamList } from "@/components/exam2/Hub";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Luyện thi" };

export default function Page() {
  return <ExamList />;
}
