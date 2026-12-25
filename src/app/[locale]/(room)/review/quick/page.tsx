import { ReviewSession } from "@/components/review/ReviewSession";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Ôn nhanh 5 thẻ" };

export default function Page() {
  return (
    <Suspense>
      <ReviewSession quick />
    </Suspense>
  );
}
