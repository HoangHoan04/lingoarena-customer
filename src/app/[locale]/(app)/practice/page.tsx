import { PracticeHub } from "@/components/practice/Hub";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Luyện tập" };

export default function Page() {
  return <PracticeHub />;
}
