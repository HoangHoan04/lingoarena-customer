import { AppShell } from "@/components/shell";
import { PRIVATE_META } from "@/lib/seo";
import type { ReactNode } from "react";

// Mặc định riêng tư; trang công khai (từ vựng, ngữ pháp, khóa học...) tự ghi đè bằng pageMeta.
export const metadata = PRIVATE_META;

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
