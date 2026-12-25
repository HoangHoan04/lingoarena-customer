import { DailyGoalStep } from "@/components/start/steps";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mục tiêu mỗi ngày" };

export default function Page() {
  return <DailyGoalStep />;
}
