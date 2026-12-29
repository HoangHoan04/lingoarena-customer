import { JsonLd, crumbsLd } from "@/components/public/JsonLd";
import { DecksView } from "@/components/vocab/Decks";
import { getDecks } from "@/lib/public-data";
import { pageMeta } from "@/lib/seo";
import { orNull } from "@/lib/server-api";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return pageMeta({
    title: "Bộ thẻ từ vựng theo chủ đề và kỳ thi",
    description: "Bộ thẻ từ vựng tiếng Anh, tiếng Trung có phiên âm, nghĩa tiếng Việt và ví dụ. Lật thẻ, trắc nghiệm, điền từ và chơi trò chơi với từng bộ.",
    path: "/vocabulary",
    image: "/og/trang/bo-the",
    index: !!(await orNull(getDecks()))?.data.length,
  });
}

export default async function Page() {
  await connection();
  const list = await orNull(getDecks());
  const qc = new QueryClient();
  // Khóa giống useDecks() lúc mở trang: trang đầu, chưa lọc, 24 bộ
  if (list) qc.setQueryData(["decks", 0, "", "ALL", 24], list);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd data={crumbsLd([["Trang chủ", "/"], ["Bộ thẻ từ vựng", "/vocabulary"]])} />
      <DecksView />
    </HydrationBoundary>
  );
}
