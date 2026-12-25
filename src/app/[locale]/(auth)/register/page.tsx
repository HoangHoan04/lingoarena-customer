import { RegisterForm } from "@/components/auth/RegisterForm";
import { Loading } from "@/components/kit";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Tạo tài khoản miễn phí" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<Loading />}>
      <RegisterForm />
    </Suspense>
  );
}
