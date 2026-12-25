import { LevelStep } from "@/components/start/steps";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Điểm bắt đầu" };

export default function Page() {
  return <LevelStep />;
}
