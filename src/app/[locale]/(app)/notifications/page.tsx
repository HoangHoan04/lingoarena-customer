import { Notifications } from "@/components/notify/Notifications";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Thông báo" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <Notifications tab={(await searchParams).tab} />;
}
