import { ListeningRoom } from "@/components/listening/Room";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bài nghe" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ListeningRoom id={(await params).id} />;
}
