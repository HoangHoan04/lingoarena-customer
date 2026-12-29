import { Crumbs } from "@/components/public/Crumbs";
import { ExamGuidePage } from "@/components/public/ExamGuidePage";
import { JsonLd, crumbsLd, orgRef, type Crumb } from "@/components/public/JsonLd";
import { EXAM_GUIDES } from "@/lib/exam-guide";
import { examOf } from "@/lib/exams";
import { absUrl, pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ exam: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(EXAM_GUIDES).map((exam) => ({ exam }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { exam } = await params;
  const g = EXAM_GUIDES[exam];
  if (!g) notFound();
  return pageMeta({ title: g.title, description: g.lead, path: `/luyen-thi/${exam}`, image: `/og/thi/${exam}`, type: "article" });
}

export default async function Page({ params }: Props) {
  const { exam } = await params;
  const g = EXAM_GUIDES[exam];
  if (!g) notFound();
  const path = `/luyen-thi/${exam}`;
  const crumbs: Crumb[] = [["Trang chủ", "/"], ["Luyện thi", "/luyen-thi"], [examOf(exam)!.name, path]];
  return (
    <>
      <JsonLd
        data={[
          crumbsLd(crumbs),
          { "@type": "Article", headline: g.title, url: absUrl(path), image: absUrl(`/og/thi/${exam}`), description: g.lead, inLanguage: "vi", dateModified: g.checked, author: orgRef, publisher: orgRef, citation: g.sources.map(([, url]) => url) },
        ]}
      />
      <Crumbs items={crumbs} />
      <ExamGuidePage slug={exam} guide={g} />
    </>
  );
}
