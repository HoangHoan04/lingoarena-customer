import { LeaguePage } from "@/components/league/Week";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Giải đấu tuần" };

export default function Page() {
  return <LeaguePage />;
}
