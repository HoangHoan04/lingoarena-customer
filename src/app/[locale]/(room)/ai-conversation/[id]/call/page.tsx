import { AiCall } from "@/components/talk/Call";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Gọi với AI" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <AiCall id={(await params).id} />;
}
