import { WritingLibrary } from "@/components/writing/Library";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Viết" };

export default function Page() {
  return <WritingLibrary />;
}
