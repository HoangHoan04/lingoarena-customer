import { Crumbs } from "@/components/public/Crumbs";
import { JsonLd, crumbsLd, type Crumb } from "@/components/public/JsonLd";
import { WordPage } from "@/components/public/WordPage";
import { getWordPage } from "@/lib/public-data";
import { absUrl, pageMeta } from "@/lib/seo";
import { wordSlug } from "@/lib/word-slug";
import { cap, ipaOf, wordAnswer } from "@/lib/word-text";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

// Dựng khi có người xem lần đầu, giữ lại một giờ
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function load(params: Props["params"]) {
  const raw = decodeURIComponent((await params).slug);
  const slug = wordSlug(raw);
  if (!slug) notFound();
  if (slug !== raw) permanentRedirect(`/tu-vung/${slug}`);
  const data = await getWordPage(slug);
  if (!data) notFound();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  return pageMeta({
    title: `${cap(d.entries[0].headword)} là gì? Nghĩa, phát âm và ví dụ`,
    description: wordAnswer(d),
    path: `/tu-vung/${d.slug}`,
    image: `/og/tu/${d.slug}`,
    index: d.isIndexed,
    type: "article",
  });
}

export default async function Page({ params }: Props) {
  const d = await load(params);
  const w = d.entries[0];
  const path = `/tu-vung/${d.slug}`;
  const crumbs: Crumb[] = [["Trang chủ", "/"], ["Từ vựng", "/tu-vung"], [w.headword, path]];
  return (
    <>
      <JsonLd
        data={[
          crumbsLd(crumbs),
          {
            "@type": "DefinedTerm",
            "@id": `${absUrl(path)}#tu`,
            url: absUrl(path),
            name: w.headword,
            inLanguage: "en",
            description: wordAnswer(d),
            ...(ipaOf(w) ? { alternateName: ipaOf(w) } : {}),
            inDefinedTermSet: { "@type": "DefinedTermSet", name: "Từ vựng tiếng Anh LingoArena", url: absUrl("/tu-vung") },
          },
        ]}
      />
      <Crumbs items={crumbs} />
      <WordPage data={d} />
    </>
  );
}
