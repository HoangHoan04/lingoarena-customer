import { GrammarSheet } from "@/components/grammar/Sheet";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bảng tóm tắt ngữ pháp" };

export default function Page() {
  return <GrammarSheet />;
}
