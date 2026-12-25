import { SupportNew } from "@/components/support/Support";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Gửi yêu cầu hỗ trợ" };

export default function Page() {
  return (
    <Suspense>
      <SupportNew />
    </Suspense>
  );
}
