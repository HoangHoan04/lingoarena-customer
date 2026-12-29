import { JsonLd, crumbsLd, orgRef } from "@/components/public/JsonLd";
import { DeckView } from "@/components/vocab/Deck";
import { deckReady, getDeck } from "@/lib/public-data";
import { absUrl, pageMeta } from "@/lib/seo";
import type { VocabDeck } from "@/types/vocabulary";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function load(params: Props["params"]) {
  const d = await getDeck(decodeURIComponent((await params).slug));
  if (!d) notFound();
  return d;
}
const descOf = (d: VocabDeck) => {
  const some = (d.words ?? []).slice(0, 5).map((w) => w.headword);
  return [d.description, `${d.itemCount} từ có phiên âm và nghĩa tiếng Việt${some.length ? `: ${[...new Set(some)].join(", ")}` : ""}.`].filter(Boolean).join(" ");
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  return pageMeta({ title: `${d.title}: ${d.itemCount} từ vựng có phiên âm và nghĩa`, description: descOf(d), path: `/vocabulary/${d.slug}`, image: `/og/bo-the/${d.slug}`, index: deckReady(d) });
}

export default async function Page({ params }: Props) {
  const d = await load(params);
  const path = `/vocabulary/${d.slug}`;
  const qc = new QueryClient();
  qc.setQueryData(["deck", d.slug], d);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd
        data={[
          crumbsLd([["Trang chủ", "/"], ["Bộ thẻ từ vựng", "/vocabulary"], [d.title, path]]),
          { "@type": "LearningResource", name: d.title, description: descOf(d), url: absUrl(path), image: absUrl(`/og/bo-the/${d.slug}`), inLanguage: "vi", learningResourceType: "Bộ thẻ từ vựng", isAccessibleForFree: true, provider: orgRef },
        ]}
      />
      <DeckView id={d.slug} />
    </HydrationBoundary>
  );
}
