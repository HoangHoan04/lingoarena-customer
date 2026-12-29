import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Đóng gói tối giản cho Docker (.next/standalone)
  output: "standalone",
  poweredByHeader: false,
  // Mọi máy đọc trang (GPTBot, ClaudeBot, Zalo...) đều nhận thẻ mô tả ngay trong <head>,
  // không chờ JavaScript. Trang lấy dữ liệu từ bộ nhớ đệm nên không chậm đi đáng kể.
  htmlLimitedBots: /./,
  compress: true,
  agentRules: false,
  // Dữ liệu nét chữ Hán đọc lúc chạy, cần chép vào gói standalone
  outputFileTracingIncludes: {
    "/hanzi/[char]": ["./node_modules/hanzi-writer-data/*.json"],
    // Phông chữ để vẽ ảnh chia sẻ
    "/og/[kind]/[slug]": ["./src/assets/og/*"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "@base-ui/react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    dangerouslyAllowSVG: true,
    contentDispositionType: "inline",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      // Ảnh upload từ Admin (Cloudinary / Catbox) và ảnh thumbnail YouTube
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "files.catbox.moe" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Đường dẫn bản 1.0 còn nằm trong lộ trình và thông báo cũ
  async redirects() {
    return [
      // Giao diện chưa có bản tiếng Anh, nên không để địa chỉ /en tạo trang trùng nội dung
      { source: "/en", destination: "/", permanent: false },
      { source: "/en/:path*", destination: "/:path*", permanent: false },
      // Trang ngữ pháp đổi sang địa chỉ tiếng Việt; bảng tóm tắt và bài tập giữ chỗ cũ
      { source: "/grammar", destination: "/ngu-phap", permanent: true },
      { source: "/grammar/:slug((?!sheet$)[^/]+)", destination: "/ngu-phap/:slug", permanent: true },
      { source: "/classroom", destination: "/classes", permanent: false },
      { source: "/classroom/:id", destination: "/classes/:id", permanent: false },
      { source: "/dashboard", destination: "/profile", permanent: false },
      { source: "/support/tickets", destination: "/support", permanent: false },
      { source: "/support/tickets/:id", destination: "/support/:id", permanent: false },
      { source: "/questions", destination: "/exams", permanent: false },
      { source: "/questions/:path*", destination: "/exams", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Mô hình nhân vật AI: nặng nên giữ một tuần, tên tệp không đổi khi thay mô hình
        source: "/characters/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=2592000",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default function config(phase: string) {
  // Build production bắt buộc có địa chỉ API thật, tránh build nhầm trỏ về localhost.
  if (
    phase === PHASE_PRODUCTION_BUILD &&
    !process.env.NEXT_PUBLIC_API_URL &&
    process.env.ALLOW_MISSING_API_URL !== "true"
  ) {
    throw new Error("Thiếu NEXT_PUBLIC_API_URL khi build production (ví dụ https://api.lingoarena.vn/api).");
  }
  return withNextIntl(nextConfig);
}
