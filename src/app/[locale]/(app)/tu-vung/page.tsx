import { Card, H2, P } from "@/components/kit";
import { Crumbs } from "@/components/public/Crumbs";
import { JsonLd, crumbsLd, type Crumb } from "@/components/public/JsonLd";
import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { getWords } from "@/lib/public-data";
import { orNull } from "@/lib/server-api";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { connection } from "next/server";

const CRUMBS: Crumb[] = [["Trang chủ", "/"], ["Từ vựng", "/tu-vung"]];
const LEVELS: Record<string, string> = { A1: "mới bắt đầu", A2: "sơ cấp", B1: "trung cấp", B2: "trên trung cấp", C1: "cao cấp", C2: "thành thạo" };

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const words = (await orNull(getWords())) ?? [];
  return pageMeta({
    title: "Từ vựng tiếng Anh theo trình độ, có phát âm và ví dụ",
    description: "Tra nghĩa tiếng Việt, phiên âm, ví dụ có dịch và lỗi phát âm người Việt hay gặp của từng từ tiếng Anh, xếp theo trình độ từ A1 đến C2.",
    path: "/tu-vung",
    image: "/og/trang/tu-vung",
    index: words.length >= 20,
  });
}

export default async function Page() {
  await connection();
  const words = (await orNull(getWords())) ?? [];
  const groups = Object.keys(LEVELS)
    .map((lv) => ({ lv, items: words.filter((w) => w.cefrLevel === lv).sort((a, b) => a.headword.localeCompare(b.headword, "en")) }))
    .filter((g) => g.items.length);
  return (
    <>
      <JsonLd data={crumbsLd(CRUMBS)} />
      <Crumbs items={CRUMBS} />
      <PageHead title="Từ vựng tiếng Anh theo trình độ" />
      <P className="text-[17px] text-ink max-w-180">
        Mỗi từ có nghĩa tiếng Việt, phiên âm Anh và Mỹ, ví dụ kèm bản dịch, cụm từ hay đi cùng và chỗ người Việt hay đọc sai. Chọn trình độ của bạn rồi học từ những từ hay gặp nhất, mỗi ngày khoảng 5 đến 10 từ là vừa sức.
      </P>
      <form action="/vocabulary/dictionary" role="search" className="flex items-center gap-2.5 max-w-180">
        <input
          type="search"
          name="q"
          required
          aria-label="Tra từ"
          placeholder="Tra tiếng Anh hoặc tiếng Việt"
          autoComplete="off"
          className="h-13 min-w-0 flex-1 px-4 rounded-[14px] bg-surface border border-line text-base text-ink placeholder:text-ink-3"
        />
        <button type="submit" className="h-13 px-5 rounded-[14px] bg-brand text-on-brand font-semibold hover:bg-brand-hover">
          Tra
        </button>
      </form>
      <P>
        Muốn học theo chủ đề, mở{" "}
        <Link href="/vocabulary" className="text-brand font-semibold">
          bộ thẻ từ vựng
        </Link>
        . Chưa rõ trình độ, làm{" "}
        <Link href="/placement-test" className="text-brand font-semibold">
          bài xếp lớp miễn phí
        </Link>
        .
      </P>
      {groups.map(({ lv, items }) => (
        <Card key={lv} className="flex flex-col gap-3 sm:p-7" id={lv.toLowerCase()}>
          <H2>
            Từ vựng {lv}, {LEVELS[lv]} ({items.length} từ)
          </H2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(230px,100%),1fr))] gap-x-6">
            {items.map((w) => (
              <li key={w.slug} className="border-b border-line-2">
                <Link href={`/tu-vung/${w.slug}`} prefetch={false} className="flex items-baseline gap-2 min-h-11 py-2.5 no-underline text-ink-2 text-[15px] hover:underline">
                  <b className="text-ink text-base" lang="en">
                    {w.headword}
                  </b>
                  <span className="min-w-0 truncate">{w.meaningVi}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      {!groups.length && <P>Danh sách đang được cập nhật. Bạn vẫn tra được từng từ ở ô phía trên.</P>}
    </>
  );
}
