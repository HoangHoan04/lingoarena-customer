import { ClassPage } from "@/components/classes/Learner";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Lớp học" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <ClassPage id={(await params).id} />
    </Suspense>
  );
}
