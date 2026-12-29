import { Card, H2, P } from "@/components/kit";
import { Crumbs } from "@/components/public/Crumbs";
import { JsonLd, crumbsLd, type Crumb } from "@/components/public/JsonLd";
import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { EXAM_GUIDES } from "@/lib/exam-guide";
import { EXAM_LIST } from "@/lib/exams";
import { pageMeta } from "@/lib/seo";

const CRUMBS: Crumb[] = [["Trang chủ", "/"], ["Luyện thi", "/luyen-thi"]];
const LEAD =
  "LingoArena có phần luyện cho năm kỳ thi: TOEIC cho công việc, IELTS Academic cho du học, VSTEP và Aptis cho chuẩn đầu ra, HSK cho tiếng Trung. Chọn kỳ thi theo nơi sẽ nhận chứng chỉ của bạn, rồi xem cấu trúc đề và cách tính điểm trước khi ôn.";

export const metadata = pageMeta({ title: "Luyện thi TOEIC, IELTS, VSTEP, Aptis, HSK", description: LEAD, path: "/luyen-thi", image: "/og/trang/luyen-thi" });

export default function Page() {
  return (
    <>
      <JsonLd data={crumbsLd(CRUMBS)} />
      <Crumbs items={CRUMBS} />
      <PageHead title="Luyện thi TOEIC, IELTS, VSTEP, Aptis và HSK" />
      <P className="text-[17px] text-ink max-w-180">{LEAD}</P>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4.5">
        {EXAM_LIST.map((e) => (
          <Card key={e.slug} className="flex flex-col gap-3">
            <H2>
              <Link href={`/luyen-thi/${e.slug}`} className="no-underline text-ink hover:underline">
                {e.name}
              </Link>
            </H2>
            <P>{EXAM_GUIDES[e.slug].lead}</P>
            <div className="flex items-center flex-wrap gap-x-5 gap-y-1 mt-auto">
              <Link href={`/luyen-thi/${e.slug}`} className="flex items-center min-h-11 font-semibold text-brand">
                Cấu trúc đề và cách ôn
              </Link>
              <Link href={`/practice/${e.slug}`} className="flex items-center min-h-11 font-semibold text-brand">
                Vào luyện
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
