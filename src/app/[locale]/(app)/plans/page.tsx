import { Plans } from "@/components/billing/Plans";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chọn gói" };

export default function Page() {
  return <Plans />;
}
