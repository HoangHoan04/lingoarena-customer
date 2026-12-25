import { SpeedReading } from "@/components/reading/Speed";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Đọc tốc độ" };

export default function Page() {
  return (
    <Suspense>
      <SpeedReading />
    </Suspense>
  );
}
