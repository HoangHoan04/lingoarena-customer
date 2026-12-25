import { FeedbackPage } from "@/components/classes/Learner";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nhận xét của giáo viên" };

export default async function Page({ params }: { params: Promise<{ id: string; workId: string }> }) {
  const { id, workId } = await params;
  return <FeedbackPage classId={id} id={workId} />;
}
