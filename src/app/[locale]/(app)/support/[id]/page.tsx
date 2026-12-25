import { SupportTicket } from "@/components/support/Support";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Yêu cầu hỗ trợ" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <SupportTicket id={(await params).id} />;
}
