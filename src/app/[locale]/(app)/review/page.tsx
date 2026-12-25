import { ReviewHome } from "@/components/review/ReviewHome";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ôn tập" };

export default function Page() {
  return <ReviewHome />;
}
