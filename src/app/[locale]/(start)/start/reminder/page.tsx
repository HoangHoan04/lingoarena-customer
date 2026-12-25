import { ReminderStep } from "@/components/start/steps";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Giờ nhắc học" };

export default function Page() {
  return <ReminderStep />;
}
