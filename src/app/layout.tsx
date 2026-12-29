import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import AppProviders from "@/providers";
import type { Metadata } from "next";
import { Be_Vietnam_Pro, Bricolage_Grotesque, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

// Chữ Hán: trình duyệt chỉ tải phần phông có chữ đang hiện trên trang.
const notoSc = Noto_Sans_SC({
  weight: ["400", "500", "700"],
  variable: "--font-noto-sc",
  display: "swap",
  preload: false,
});

const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");var d=document.documentElement.dataset;d.font=localStorage.getItem("la-font")||"M";d.motion=localStorage.getItem("la-motion")||"on"}catch(e){}`;

// Địa chỉ chính thức (canonical) do từng trang tự khai bằng pageMeta, không đặt ở đây:
// đặt ở layout thì mọi trang con đều bị coi là trang chủ.
export const metadata: Metadata = {
  title: {
    default: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi",
    template: "%s | LingoArena",
  },
  description:
    "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, bằng tiếng Việt. Ôn tập ngắt quãng, trò chơi từ vựng và luyện thi TOEIC, IELTS, VSTEP, Aptis, HSK.",
  metadataBase: new URL(SITE_URL),
  applicationName: "LingoArena",
  category: "education",
  referrer: "origin-when-cross-origin",
  icons: {
    icon: [
      { url: "/images/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/images/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favicon.ico" },
    ],
    apple: [{ url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      className={cn("h-full antialiased", beVietnam.variable, bricolage.variable, notoSc.variable, "font-sans")}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-ground text-ink">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
