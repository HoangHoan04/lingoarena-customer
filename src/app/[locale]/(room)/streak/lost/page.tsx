import { StreakLost } from "@/components/league/Quests";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bắt đầu lại từ hôm nay" };

export default function Page() {
  return <StreakLost />;
}
