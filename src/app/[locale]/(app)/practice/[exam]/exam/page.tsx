import { ExamReady } from "@/components/exam2/Ready";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Vào thi" };

export default async function Page({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  return (
    <Suspense>
      <ExamReady slug={exam} />
    </Suspense>
  );
}
