import { WordView } from "@/components/vocab/Word";
import { getWordById } from "@/lib/public-data";
import { orNull } from "@/lib/server-api";
import { wordSlug } from "@/lib/word-slug";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";

export const metadata: Metadata = { title: "Chi tiết từ" };

/** Từ tiếng Anh trong từ điển đã có trang riêng; địa chỉ cũ này còn phục vụ từ trong bài học và chữ Hán. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const slug = wordSlug((await orNull(getWordById(id)))?.headword ?? "");
  if (slug) permanentRedirect(`/tu-vung/${slug}`);
  return <WordView id={id} />;
}
