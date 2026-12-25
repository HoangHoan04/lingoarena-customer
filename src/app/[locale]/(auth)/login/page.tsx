import { LoginForm } from "@/components/auth/LoginForm";
import { Loading } from "@/components/kit";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LoginForm />
    </Suspense>
  );
}
