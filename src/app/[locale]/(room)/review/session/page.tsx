import { ReviewSession } from "@/components/review/ReviewSession";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Ôn thẻ" };

export default function Page() {
  return (
    <Suspense>
      <ReviewSession />
    </Suspense>
  );
}
