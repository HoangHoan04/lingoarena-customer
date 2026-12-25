import { CourseDone } from "@/components/course2/Done";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Hoàn thành khóa học" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <CourseDone id={(await params).slug} />;
}
