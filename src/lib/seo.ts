import type { Metadata } from "next";
import { SITE_URL } from "./site";

export const SITE_NAME = "LingoArena";
export const absUrl = (path: string) => `${SITE_URL}${path === "/" ? "/" : path}`;

/** Cắt mô tả gọn ở ranh giới từ, vừa phần Google hiển thị. */
export function clip(text: string, max = 158) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,.;:]$/, "")}…`;
}

/**
 * Thẻ mô tả cho một trang công khai. `path` là địa chỉ chính thức của trang (canonical).
 * Trang nào không gọi hàm này thì nằm trong nhóm riêng tư và được đánh dấu noindex ở layout.
 */
export function pageMeta({
  title,
  description,
  path,
  absolute,
  image = "/og/trang/chu",
  index = true,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  /** Giữ nguyên tiêu đề, không thêm " | LingoArena". */
  absolute?: boolean;
  image?: string;
  /** false khi trang mở được nhưng nội dung chưa đủ để đưa lên Google. */
  index?: boolean;
  type?: "website" | "article";
}): Metadata {
  const desc = clip(description);
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title: absolute ? { absolute: title } : title,
    description: desc,
    alternates: { canonical: path },
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: true },
    openGraph: { type, locale: "vi_VN", siteName: SITE_NAME, url: path, title, description: desc, images },
    twitter: { card: "summary_large_image", title, description: desc, images: [image] },
  };
}

/** Trang cá nhân hoặc phòng học: không đưa lên công cụ tìm kiếm. */
export const PRIVATE_META: Metadata = { robots: { index: false, follow: true } };
