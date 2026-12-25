import { ItemsView } from "@/components/review/Items";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Kho kiến thức" };

export default function Page() {
  return (
    <Suspense>
      <ItemsView />
    </Suspense>
  );
}
