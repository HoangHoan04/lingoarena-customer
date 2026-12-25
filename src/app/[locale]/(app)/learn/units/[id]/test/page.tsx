import { UnitTestView } from "@/components/learn/UnitViews";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kiểm tra đơn vị" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <UnitTestView id={(await params).id} />;
}
