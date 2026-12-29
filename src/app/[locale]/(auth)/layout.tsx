import { PRIVATE_META } from "@/lib/seo";
import type { ReactNode } from "react";

export const metadata = PRIVATE_META;

/** Mỗi trang tài khoản tự dựng khung bằng AuthFrame vì cột trái khác nhau theo bước. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}
