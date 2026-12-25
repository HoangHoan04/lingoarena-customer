import { CoursesPage } from "@/components/course2/Courses";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Khóa học video" };

export default function Page() {
  return <CoursesPage />;
}
