import { StudyView } from "@/components/vocab/Study";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Học bộ thẻ" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <StudyView id={(await params).slug} />;
}
