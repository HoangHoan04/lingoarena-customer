import { Rewrite } from "@/components/writing/Rewrite";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Viết lại câu" };

export default function Page() {
  return <Rewrite />;
}
