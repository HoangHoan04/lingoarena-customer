import { ExamHub } from "@/components/exam2/Hub";
import { ExamReady } from "@/components/exam2/Ready";
import { examOf } from "@/lib/exams";
import type { Metadata } from "next";
import { Suspense } from "react";

type Props = { params: Promise<{ exam: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = examOf((await params).exam);
  return { title: e ? `Luyện thi ${e.name}` : "Vào thi" };
}

/** `/practice/toeic` là trang kỳ thi; đường dẫn cũ `/practice/<mã đề>` mở thẳng sảnh chờ của đề. */
export default async function Page({ params }: Props) {
  const { exam } = await params;
  const known = examOf(exam)?.slug === exam.toLowerCase();
  return <Suspense>{known ? <ExamHub slug={exam} /> : <ExamReady slug={exam} />}</Suspense>;
}
