import { PRIVATE_META } from "@/lib/seo";
import type { ReactNode } from "react";

export const metadata = PRIVATE_META;

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
