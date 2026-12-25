import { FriendPage } from "@/components/league/Friends";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Trang bạn bè" };

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  return <FriendPage id={(await params).username} />;
}
