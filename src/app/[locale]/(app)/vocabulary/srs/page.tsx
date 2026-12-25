import { SrsView } from "@/components/review/Srs";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Lịch ôn hoạt động ra sao" };

export default function Page() {
  return <SrsView />;
}
