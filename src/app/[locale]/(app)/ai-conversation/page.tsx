import { AiHome } from "@/components/talk/Ai";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nói chuyện với AI" };

export default function Page() {
  return <AiHome />;
}
