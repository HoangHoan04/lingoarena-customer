import { GradedLibrary } from "@/components/reading/Graded";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Truyện phân cấp" };

export default function Page() {
  return <GradedLibrary />;
}
