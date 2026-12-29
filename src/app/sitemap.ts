import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/seo";

/** Trang cố định có nội dung ngay trong HTML. Trang cá nhân và trang còn trống không khai ở đây. */
const PAGES = ["/", "/pricing", "/about", "/placement-test", "/sources", "/terms", "/privacy", "/operating"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: absUrl(path) }));
}
