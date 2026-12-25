import { PlacementIntro } from "@/components/start/Placement";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bài xếp lớp" };

export default function Page() {
  return <PlacementIntro />;
}
