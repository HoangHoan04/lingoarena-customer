import { JsonLd, ORG_ID, orgRef } from "@/components/public/JsonLd";
import { Landing } from "@/components/site/Landing";
import { SITE_NAME, absUrl, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi",
  description:
    "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, giải thích bằng tiếng Việt, rồi nối thẳng sang TOEIC, IELTS, VSTEP, Aptis và HSK.",
  path: "/",
  absolute: true,
});

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={[
          { ...orgRef, description: "Nền tảng học tiếng Anh, tiếng Trung và luyện thi cho người Việt.", logo: absUrl("/images/android-chrome-512x512.png") },
          { "@type": "WebSite", "@id": `${absUrl("/")}#web`, url: absUrl("/"), name: SITE_NAME, inLanguage: "vi", publisher: { "@id": ORG_ID } },
        ]}
      />
      <Landing />
    </>
  );
}
