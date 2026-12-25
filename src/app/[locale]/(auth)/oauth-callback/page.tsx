import { OAuthCallback } from "@/components/auth/OAuthCallback";
import { Loading } from "@/components/kit";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Đang nối tài khoản", robots: { index: false } };

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<Loading />}>
      <OAuthCallback />
    </Suspense>
  );
}
