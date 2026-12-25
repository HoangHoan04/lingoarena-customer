import { LessonRoom } from "@/components/course2/Lesson";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Bài học video" };

export default async function Page({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  return (
    <Suspense>
      <LessonRoom slug={slug} id={lessonId} />
    </Suspense>
  );
}
