import { ListeningLibrary } from "@/components/listening/Library";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nghe" };

export default function Page() {
  return <ListeningLibrary />;
}
