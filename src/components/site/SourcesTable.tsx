"use client";

import { Card, H2, SkeletonList, Table } from "@/components/kit";
import { appApi } from "@/services/v2";
import { useQuery } from "@tanstack/react-query";

/** Phần mềm và dữ liệu đóng kèm trang web. Nguồn nội dung bài học lấy từ API. */
const LIBRARIES: [string, string, string, string][] = [
  ["Make Me a Hanzi, hanzi-writer-data", "Dữ liệu nét chữ Hán", "Arphic Public License", "https://github.com/skishore/makemeahanzi"],
  ["Hanzi Writer", "Vẽ và chấm nét chữ", "MIT", "https://hanziwriter.org"],
  ["Lucide", "Biểu tượng", "ISC", "https://lucide.dev"],
  ["Be Vietnam Pro, Bricolage Grotesque, Noto Sans SC", "Phông chữ", "SIL Open Font License 1.1", "https://fonts.google.com"],
];

const ext = (label: string, url?: string) =>
  url ? (
    <a href={url} target="_blank" rel="noreferrer" className="text-brand">
      {label}
    </a>
  ) : (
    label
  );

export function SourcesTable() {
  const q = useQuery({ queryKey: ["sources"], queryFn: appApi.sources, retry: false });
  return (
    <>
      <Card className="flex flex-col gap-2">
        <H2>Nội dung bài học</H2>
        {q.isLoading ? (
          <SkeletonList rows={2} />
        ) : q.data?.length ? (
          <Table
            caption="Nguồn nội dung"
            columns={[
              { label: "Nguồn", width: 30 },
              { label: "Dùng để làm gì", width: 34 },
              { label: "Giấy phép", width: 22 },
              { label: "Số mục", width: 14, align: "right" },
            ]}
            rows={q.data.map((s) => [
              ext(s.source, s.url),
              s.usedFor.join(", "),
              s.license,
              s.count == null ? "Chưa thống kê" : s.count.toLocaleString("vi-VN"),
            ])}
          />
        ) : (
          <p className="text-[15px] text-ink-2 py-2">
            {q.isError ? "Chưa tải được danh sách nguồn. Bạn thử lại sau." : "Chưa có mục nội dung nào từ nguồn ngoài."}
          </p>
        )}
      </Card>
      <Card className="flex flex-col gap-2">
        <H2>Dữ liệu và phần mềm đi kèm trang web</H2>
        <Table
          caption="Phần mềm đi kèm"
          columns={[
            { label: "Nguồn", width: 40 },
            { label: "Dùng để làm gì", width: 32 },
            { label: "Giấy phép", width: 28 },
          ]}
          rows={LIBRARIES.map(([n, u, l, url]) => [ext(n, url), u, l])}
        />
      </Card>
    </>
  );
}
