import { CustomPromptForm } from "@/components/writing/Library";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tự nhập đề" };

export default function Page() {
  return <CustomPromptForm />;
}
