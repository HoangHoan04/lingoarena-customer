import { BoardPage } from "@/components/league/Board";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bảng xếp hạng" };

export default function Page() {
  return <BoardPage />;
}
