import { SourcesTable } from "@/components/site/SourcesTable";
import { P } from "@/components/kit";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Nguồn dữ liệu và giấy phép",
  description:
    "Các dự án dữ liệu mở và thư viện mà LingoArena sử dụng, kèm giấy phép.",
  path: "/sources",
});

export default function SourcesPage() {
  return (
    <div className="px-5 sm:px-10 py-10 sm:py-14">
      <div className="max-w-300 w-full mx-auto flex flex-col gap-7">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[32px] sm:text-[40px] font-extrabold leading-[1.15]">Nguồn dữ liệu và giấy phép</h1>
        <P className="text-[17px] max-w-180">
          Một phần từ điển, câu ví dụ và dữ liệu nét chữ đến từ các dự án mở. Cảm ơn cộng đồng đã xây dựng chúng.
        </P>
        <SourcesTable />
      </div>
    </div>
  );
}
