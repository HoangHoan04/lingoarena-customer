import { PinyinView } from "@/components/learn/PinyinView";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bảng pinyin" };

export default function Page() {
  return <PinyinView />;
}
