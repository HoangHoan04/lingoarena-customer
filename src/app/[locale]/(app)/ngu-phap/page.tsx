import { GrammarTopics } from "@/components/grammar/Topics";
import { JsonLd, crumbsLd } from "@/components/public/JsonLd";
import { getTopics } from "@/lib/public-data";
import { pageMeta } from "@/lib/seo";
import { orNull } from "@/lib/server-api";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return pageMeta({
    title: "Ngữ pháp tiếng Anh, tiếng Trung có so sánh với tiếng Việt",
    description: "Bài ngữ pháp ngắn xếp theo trình độ: công thức, ví dụ có dịch, lỗi người Việt hay mắc và bài tập làm ngay, không cần đăng nhập.",
    path: "/ngu-phap",
    image: "/og/trang/ngu-phap",
    index: !!(await orNull(getTopics()))?.length,
  });
}

export default async function Page() {
  await connection();
  const topics = await orNull(getTopics());
  const qc = new QueryClient();
  // Danh sách chỉ cần tên bài, bỏ phần nội dung cho nhẹ trang
  if (topics) qc.setQueryData(["grammar-topics", "", "ALL"], topics.map((t) => ({ ...t, structures: undefined, parent: t.parent && { ...t.parent, structures: undefined } })));
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd data={crumbsLd([["Trang chủ", "/"], ["Ngữ pháp", "/ngu-phap"]])} />
      <GrammarTopics />
    </HydrationBoundary>
  );
}
