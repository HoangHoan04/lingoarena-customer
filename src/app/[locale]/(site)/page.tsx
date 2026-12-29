import { Landing } from "@/components/site/Landing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi",
  description:
    "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, giải thích bằng tiếng Việt, rồi nối thẳng sang TOEIC, IELTS, VSTEP, Aptis và HSK.",
  path: "/",
  absolute: true,
});

export default function HomePage() {
  return <Landing />;
}
