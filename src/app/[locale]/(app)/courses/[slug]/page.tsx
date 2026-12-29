import { CoursePage } from "@/components/course2/Courses";
import { JsonLd, crumbsLd, orgRef } from "@/components/public/JsonLd";
import { courseReady, getCourse } from "@/lib/public-data";
import { plain } from "@/lib/grammar-text";
import { absUrl, clip, pageMeta } from "@/lib/seo";
import type { VideoCourse } from "@/types/v2";
import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = () => [];

async function load(params: Props["params"]) {
  const c = await getCourse(decodeURIComponent((await params).slug));
  if (!c) notFound();
  return c;
}
const descOf = (c: VideoCourse) => plain(c.shortDescription) || plain(c.description) || `Khóa học video ${c.title} trên LingoArena.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load(params);
  return pageMeta({ title: c.title, description: descOf(c), path: `/courses/${c.slug}`, image: `/og/khoa-hoc/${c.slug}`, index: courseReady(c) });
}

export default async function Page({ params }: Props) {
  const c = await load(params);
  const path = `/courses/${c.slug}`;
  const price = c.price == null || c.price === "" ? null : Number(c.price);
  const qc = new QueryClient();
  qc.setQueryData(["course", c.slug], c);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <JsonLd
        data={[
          crumbsLd([["Trang chủ", "/"], ["Khóa học video", "/courses"], [c.title, path]]),
          {
            "@type": "Course",
            name: c.title,
            description: clip(descOf(c), 300),
            url: absUrl(path),
            image: absUrl(`/og/khoa-hoc/${c.slug}`),
            inLanguage: "vi",
            provider: orgRef,
            ...(c.levelFrom ? { educationalLevel: [...new Set([c.levelFrom, c.levelTo].filter(Boolean))].join(" - ") } : {}),
            ...(price != null ? { offers: { "@type": "Offer", category: price > 0 ? "Paid" : "Free", price, priceCurrency: "VND" } } : {}),
            ...(c.estimatedMinutes
              ? { hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: `PT${c.estimatedMinutes}M`, ...(c.instructorName ? { instructor: { "@type": "Person", name: c.instructorName } } : {}) } }
              : {}),
          },
        ]}
      />
      <CoursePage id={c.slug} />
    </HydrationBoundary>
  );
}
