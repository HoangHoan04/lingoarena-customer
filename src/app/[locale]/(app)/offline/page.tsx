import { Offline } from "@/components/offline/Offline";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Học khi mất mạng" };

export default function Page() {
  return <Offline />;
}
