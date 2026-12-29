import { CoursesPage } from "@/components/course2/Courses";
import { JsonLd, crumbsLd } from "@/components/public/JsonLd";
import { getCourses } from "@/lib/public-data";
import { pageMeta } from "@/lib/seo";
import { orNull } from "@/lib/server-api";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return pageMeta({
    title: "Khóa học video tiếng Anh, tiếng Trung và luyện thi",
    description: "Bài giảng video theo chủ đề và kỳ thi, giải thích bằng tiếng Việt, có bài tập kèm theo. Học lúc nào cũng được, dừng ở đâu mở lại ở đó.",
    path: "/courses",
    image: "/og/trang/khoa-hoc",
    index: !!(await orNull(getCourses()))?.data.length,
  });
}

export default async function Page() {
  await connection();
  const list = await orNull(getCourses());
  const qc = new QueryClient();
  if (list) qc.setQueryData(["courses"], list);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd data={crumbsLd([["Trang chủ", "/"], ["Khóa học video", "/courses"]])} />
      <CoursesPage />
    </HydrationBoundary>
  );
}
