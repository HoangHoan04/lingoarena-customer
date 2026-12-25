import { SectionsView } from "@/components/learn/SectionsView";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tất cả các phần" };

export default function Page() {
  return <SectionsView />;
}
