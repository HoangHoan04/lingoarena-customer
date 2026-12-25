import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const locales = ["vi", "en"] as const;

// Trang công khai, không cần đăng nhập. Trang cá nhân (đường học, hồ sơ...) không đưa vào sitemap.
const publicPages: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
  { path: "", priority: 1.0, changeFrequency: "weekly" },
  { path: "/courses", priority: 0.9, changeFrequency: "daily" },
  { path: "/vocabulary", priority: 0.9, changeFrequency: "weekly" },
  { path: "/grammar", priority: 0.9, changeFrequency: "weekly" },
  { path: "/reading", priority: 0.8, changeFrequency: "weekly" },
  { path: "/listening", priority: 0.8, changeFrequency: "weekly" },
  { path: "/writing", priority: 0.8, changeFrequency: "weekly" },
  { path: "/speaking", priority: 0.8, changeFrequency: "weekly" },
  { path: "/exams", priority: 0.9, changeFrequency: "weekly" },
  { path: "/practice", priority: 0.8, changeFrequency: "weekly" },
  { path: "/practice/toeic", priority: 0.8, changeFrequency: "weekly" },
  { path: "/practice/ielts", priority: 0.8, changeFrequency: "weekly" },
  { path: "/practice/vstep", priority: 0.8, changeFrequency: "weekly" },
  { path: "/practice/aptis", priority: 0.7, changeFrequency: "weekly" },
  { path: "/practice/hsk", priority: 0.8, changeFrequency: "weekly" },
  { path: "/reading/graded", priority: 0.7, changeFrequency: "weekly" },
  { path: "/chinese/hanzi", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pricing", priority: 0.7, changeFrequency: "monthly" },
  { path: "/support", priority: 0.5, changeFrequency: "monthly" },
  { path: "/sources", priority: 0.3, changeFrequency: "yearly" },
  { path: "/placement-test", priority: 0.8, changeFrequency: "monthly" },
  { path: "/ai-conversation", priority: 0.7, changeFrequency: "monthly" },
  { path: "/leaderboard", priority: 0.6, changeFrequency: "daily" },
  { path: "/about", priority: 0.5, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/operating", priority: 0.3, changeFrequency: "yearly" },
];

const localizedUrl = (locale: (typeof locales)[number], path: string) =>
  locale === "vi" ? `${SITE_URL}${path || "/"}` : `${SITE_URL}/${locale}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return publicPages.map((page) => ({
    url: localizedUrl("vi", page.path),
    lastModified,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l, localizedUrl(l, page.path)])),
    },
  }));
}
