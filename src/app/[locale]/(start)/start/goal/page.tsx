import { GoalStep } from "@/components/start/steps";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chọn mục tiêu" };

export default function Page() {
  return <GoalStep />;
}
