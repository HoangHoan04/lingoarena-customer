import { PlacementResultView } from "@/components/start/Placement";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kết quả xếp lớp" };

export default function Page() {
  return <PlacementResultView />;
}
