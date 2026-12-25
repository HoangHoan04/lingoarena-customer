import { ReadingLibrary } from "@/components/reading/Library";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Đọc" };

export default function Page() {
  return <ReadingLibrary />;
}
