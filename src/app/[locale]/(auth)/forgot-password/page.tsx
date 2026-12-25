import { ForgotForm } from "@/components/auth/ForgotForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Đặt lại mật khẩu" };

export default function ForgotPasswordPage() {
  return <ForgotForm />;
}
