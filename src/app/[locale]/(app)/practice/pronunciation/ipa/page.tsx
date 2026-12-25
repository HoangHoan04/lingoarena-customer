import { IpaTable } from "@/components/pron/Overview";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bảng phiên âm" };

export default function Page() {
  return <IpaTable />;
}
