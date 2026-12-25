import { SessionRoom } from "@/components/exercise/SessionRoom";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bài học" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SessionRoom start={{ type: "LESSON", lessonId: id }} />;
}
