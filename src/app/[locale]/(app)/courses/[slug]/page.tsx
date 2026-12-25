import { CoursePage } from "@/components/course2/Courses";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Khóa học" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <CoursePage id={(await params).slug} />;
}
