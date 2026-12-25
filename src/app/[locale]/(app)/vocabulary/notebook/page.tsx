import { NotebookView } from "@/components/review/Notebook";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sổ tay từ vựng" };

export default function Page() {
  return <NotebookView />;
}
