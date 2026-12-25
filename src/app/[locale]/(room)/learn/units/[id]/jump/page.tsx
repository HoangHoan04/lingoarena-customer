import { SessionRoom } from "@/components/exercise/SessionRoom";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Thi vượt" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SessionRoom start={{ type: "JUMP", unitId: id }} />;
}
