import { Drill } from "@/components/exam2/Drill";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Luyện từng phần" };

export default async function Page({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  return (
    <Suspense>
      <Drill slug={exam} />
    </Suspense>
  );
}
