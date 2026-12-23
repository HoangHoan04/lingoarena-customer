import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const privatePaths = ["/dashboard", "/profile", "/notifications", "/classes", "/path", "/login", "/register", "/oauth-callback"];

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
