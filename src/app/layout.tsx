import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import AppProviders from "@/providers";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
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

export const metadata: Metadata = {
  title: {
    default: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi",
    template: "%s | LingoArena",
  },
  description:
    "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, bằng tiếng Việt. Ôn tập ngắt quãng, trò chơi từ vựng và luyện thi TOEIC, IELTS, VSTEP, Aptis, HSK.",
  keywords: [
    "LingoArena",
    "luyện thi tiếng Anh",
    "học tiếng Trung",
    "luyện thi HSK",
    "ôn thi VSTEP B1 B2 C1",
    "Aptis ESOL British Council",
    "học từ vựng flashcard SRS",
    "chấm writing speaking AI",
  ],
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi",
    description:
      "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, bằng tiếng Việt, đến khi thi được.",
    type: "website",
    locale: "vi_VN",
    url: SITE_URL,
    siteName: "LingoArena",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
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
