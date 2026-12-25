import { FriendsPage } from "@/components/league/Friends";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Bạn bè" };

export default function Page() {
  return (
    <Suspense>
      <FriendsPage />
    </Suspense>
  );
}
