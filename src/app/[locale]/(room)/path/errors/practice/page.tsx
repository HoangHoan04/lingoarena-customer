import { ErrorDrill } from "@/components/exam2/Drill";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Luyện lại câu sai" };

export default function Page() {
  return (
    <Suspense>
      <ErrorDrill />
    </Suspense>
  );
}
