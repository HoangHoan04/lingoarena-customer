import { Profile } from "@/components/profile2/Profile";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Hồ sơ" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <Profile tab={(await searchParams).tab} />;
}
