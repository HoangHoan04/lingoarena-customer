import { Landing } from "@/components/site/Landing";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "LingoArena: học tiếng Anh, tiếng Trung và luyện thi" },
  description:
    "Học tiếng Anh và tiếng Trung mỗi ngày 10 phút, giải thích bằng tiếng Việt, rồi nối thẳng sang TOEIC, IELTS, VSTEP, Aptis và HSK.",
};

export default function HomePage() {
  return <Landing />;
}
