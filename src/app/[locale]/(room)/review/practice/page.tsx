import { SessionRoom } from "@/components/exercise/SessionRoom";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ôn chỗ hay sai" };

export default async function Page({ searchParams }: { searchParams: Promise<{ items?: string }> }) {
  const ids = (await searchParams).items?.split(",").filter(Boolean).slice(0, 20);
  return (
    <SessionRoom
      start={ids?.length ? { type: "ITEMS", itemIds: ids } : { type: "REVIEW", limit: 12 }}
      back="/review"
    />
  );
}
