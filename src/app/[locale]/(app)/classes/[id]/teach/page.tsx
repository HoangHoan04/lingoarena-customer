import { TeachPage } from "@/components/classes/Teach";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Trang giáo viên" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <TeachPage id={(await params).id} />
    </Suspense>
  );
}
