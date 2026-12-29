import { GrammarTopicView } from "@/components/grammar/Topic";
import { Credit } from "@/components/public/Credit";
import { Crumbs } from "@/components/public/Crumbs";
import { JsonLd, crumbsLd, orgRef, type Crumb } from "@/components/public/JsonLd";
import { topicAnswer } from "@/lib/grammar-text";
import { getTopic, topicReady } from "@/lib/public-data";
import { absUrl, clip, pageMeta } from "@/lib/seo";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function load(params: Props["params"]) {
  const t = await getTopic(decodeURIComponent((await params).slug));
  if (!t) notFound();
  return t;
}
const nameOf = (t: { title: string; titleEn?: string | null }) => (t.titleEn && t.titleEn.toLowerCase() !== t.title.toLowerCase() ? `${t.title} (${t.titleEn})` : t.title);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await load(params);
  return pageMeta({
    title: `${nameOf(t)}: công thức, cách dùng, lỗi hay mắc`,
    description: topicAnswer(t),
    path: `/ngu-phap/${t.slug}`,
    image: `/og/ngu-phap/${t.slug}`,
    index: topicReady(t),
    type: "article",
  });
}

export default async function Page({ params }: Props) {
  const t = await load(params);
  const path = `/ngu-phap/${t.slug}`;
  const crumbs: Crumb[] = [["Trang chủ", "/"], ["Ngữ pháp", "/ngu-phap"], [t.title, path]];
  const qc = new QueryClient();
  qc.setQueryData(["grammar-topic", t.slug], t);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd
        data={[
          crumbsLd(crumbs),
          {
            "@type": ["LearningResource", "Article"],
            headline: clip(nameOf(t), 110),
            url: absUrl(path),
            image: absUrl(`/og/ngu-phap/${t.slug}`),
            description: topicAnswer(t),
            inLanguage: "vi",
            learningResourceType: "Bài ngữ pháp",
            ...(t.cefrLevel ? { educationalLevel: t.cefrLevel } : {}),
            isAccessibleForFree: true,
            ...(t.updatedAt ? { dateModified: t.updatedAt } : {}),
            author: orgRef,
            publisher: orgRef,
          },
        ]}
      />
      <Crumbs items={crumbs} />
      <GrammarTopicView id={t.slug} />
      <Credit updatedAt={t.updatedAt} />
    </HydrationBoundary>
  );
}
