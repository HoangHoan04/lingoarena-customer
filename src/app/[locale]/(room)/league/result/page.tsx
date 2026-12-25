import { LeagueEnd } from "@/components/league/Week";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kết quả giải tuần" };

export default function Page() {
  return <LeagueEnd />;
}
