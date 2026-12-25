import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const privatePaths = [
  "/learn", "/review", "/league", "/quests", "/achievements", "/streak", "/shop", "/friends", "/u/",
  "/profile", "/notifications", "/classes", "/path", "/checkout", "/orders", "/support/tickets",
  "/practice/history", "/practice/attempts", "/writing/submissions", "/start",
  "/login", "/register", "/forgot-password", "/oauth-callback", "/offline",
];

export default function robots(): MetadataRoute.Robots {
  // Chỉ cho máy tìm kiếm lập chỉ mục khi chạy trên tên miền thật
  const isProductionSite = !SITE_URL.includes("localhost") && !SITE_URL.includes("staging");
  return {
    rules: isProductionSite
      ? { userAgent: "*", allow: "/", disallow: [...privatePaths, ...privatePaths.map((p) => `/en${p}`)] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
