import { Checkout } from "@/components/billing/Checkout";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Thanh toán" };

export default async function Page({ params }: { params: Promise<{ orderId: string }> }) {
  return <Checkout id={(await params).orderId} />;
}
