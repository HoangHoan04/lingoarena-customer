"use client";

import { Btn, Card, H2, P, Table } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { Link } from "@/i18n/routing";
import type { ExamGuide } from "@/lib/exam-guide";
import { EXAM_LIST, HSK_LEVELS, examOf } from "@/lib/exams";
import { Credit } from "./Credit";

export function ExamGuidePage({ slug, guide: g }: { slug: string; guide: ExamGuide }) {
  const e = examOf(slug)!;
  const zh = e.code === "HSK";
  const table = zh ? { caption: "Đề HSK mới theo từng cấp", columns: ["Cấp", "Nghe", "Đọc", "Viết", "Điểm đạt"], rows: HSK_LEVELS } : g.table;
  return (
    <>
      <PageHead title={g.title} actions={<Btn href={`/practice/${slug}`}>Vào luyện {e.name.split(" ")[0]}</Btn>} />
      <TwoCol
        side={
          <>
            <Card className="flex flex-col gap-3.5">
              <H2>Bắt đầu từ đâu</H2>
              <P>Chưa rõ trình độ thì làm bài xếp lớp trước. Đã có nền thì luyện từng phần, không tính giờ, rồi mới thi thử cả đề.</P>
              <Btn href="/placement-test">Kiểm tra trình độ</Btn>
              <Btn kind="sec" href={`/practice/${slug}/drill?skill=${e.parts[0].skill}`}>
                Luyện từng phần
              </Btn>
              <Btn kind="sec" href={zh ? "/chinese/hanzi" : "/tu-vung"}>
                {zh ? "Tra chữ Hán" : "Học từ vựng"}
              </Btn>
            </Card>
            <Card className="flex flex-col gap-1">
              <H2>Kỳ thi khác</H2>
              {EXAM_LIST.filter((x) => x.slug !== slug).map((x) => (
                <Link key={x.slug} href={`/luyen-thi/${x.slug}`} className="flex items-center min-h-11 no-underline text-ink-2 text-base hover:underline">
                  {x.name}
                </Link>
              ))}
            </Card>
          </>
        }
      >
        <Card className="sm:p-7">
          <p className="text-[17px] sm:text-lg leading-[1.6] text-ink">{g.lead}</p>
        </Card>
        <Card className="flex flex-col gap-4 sm:p-7">
          <H2>Cấu trúc đề {e.name}</H2>
          <Table caption={`Các phần của đề ${e.name}`} minWidth={560} columns={[{ label: "Phần" }, { label: "Số câu" }, { label: "Thời gian" }, { label: "Nội dung" }]} rows={g.parts.map(([n, ...r]) => [<b key="n">{n}</b>, ...r])} />
        </Card>
        <Card className="flex flex-col gap-4 sm:p-7">
          <H2>Cách tính điểm</H2>
          {g.score.map((t) => (
            <P key={t} className="text-base">
              {t}
            </P>
          ))}
          {table && <Table caption={table.caption} minWidth={zh ? 620 : 420} columns={table.columns.map((label) => ({ label }))} rows={table.rows} />}
        </Card>
        <Card className="flex flex-col gap-4 sm:p-7">
          <H2>Người Việt hay mất điểm ở đâu</H2>
          <dl className="flex flex-col gap-4">
            {g.viet.map(([t, d]) => (
              <div key={t} className="flex flex-col gap-1">
                <dt className="text-[17px] font-semibold">{t}</dt>
                <dd className="text-base leading-[1.6] text-ink-2">{d}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <section className="flex flex-col gap-5" aria-label="Câu hỏi thường gặp">
          {g.faq.map(([q, a]) => (
            <Card key={q} as="div" className="flex flex-col gap-2 sm:p-7">
              <H2>{q}</H2>
              <P className="text-base">{a}</P>
            </Card>
          ))}
        </section>
        <Card className="flex flex-col gap-2 sm:p-7">
          <H2>Nguồn đối chiếu</H2>
          <ul className="flex flex-col gap-1">
            {g.sources.map(([label, url]) => (
              <li key={url}>
                <a href={url} rel="noopener" target="_blank" className="text-brand font-medium">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <P>LingoArena không liên kết với đơn vị tổ chức kỳ thi. Lịch thi, lệ phí và quy định mới nhất xem ở trang chính thức.</P>
        </Card>
        <Credit updatedAt={g.checked} />
      </TwoCol>
    </>
  );
}
