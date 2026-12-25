import { TipsView } from "@/components/learn/UnitViews";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mẹo của đơn vị" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <TipsView id={(await params).id} />;
}
