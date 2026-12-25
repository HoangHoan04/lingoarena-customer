import { ErrorBook } from "@/components/exam2/Path";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

export default function Page() {
  return <ErrorBook />;
}
