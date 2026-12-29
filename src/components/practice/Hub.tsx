"use client";

import { Btn, H2, TONE, type Tone } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useMounted } from "@/components/kit";
import { useMyCourses } from "@/hooks/useLearn";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/stores/useResumeStore";
import { BookOpen, BookOpenText, Clapperboard, Gamepad2, GraduationCap, Headphones, Languages, MessagesSquare, Mic, PenLine, Route, School, SpellCheck, Users, X, type LucideIcon } from "lucide-react";

type T = { icon: LucideIcon; title: string; desc: string; tone: Tone; href: string };
const SKILLS: T[] = [
  { icon: BookOpen, title: "Từ vựng", desc: "Bộ thẻ, từ điển", tone: "brand", href: "/vocabulary" },
  { icon: SpellCheck, title: "Ngữ pháp", desc: "Lý thuyết và bài tập", tone: "violet", href: "/ngu-phap" },
  { icon: Headphones, title: "Nghe", desc: "Chép chính tả, hỏi đáp", tone: "ok", href: "/listening" },
  { icon: BookOpenText, title: "Đọc", desc: "Bài đọc và truyện theo trình độ", tone: "amber", href: "/reading" },
  { icon: PenLine, title: "Viết", desc: "AI chấm theo tiêu chí thi", tone: "bad", href: "/writing" },
  { icon: Mic, title: "Phát âm", desc: "Chấm từng âm", tone: "violet", href: "/practice/pronunciation" },
  { icon: MessagesSquare, title: "Nói với AI", desc: "Trò chuyện, sửa lỗi ngay", tone: "brand", href: "/ai-conversation" },
  { icon: Users, title: "Phòng nói", desc: "Nói cùng người học khác", tone: "ok", href: "/speaking" },
  { icon: Gamepad2, title: "Trò chơi", desc: "19 trò với bộ thẻ của bạn", tone: "gold", href: "/vocabulary/games" },
];
const HANZI: T = { icon: Languages, title: "Chữ Hán", desc: "Tra và tập viết nét", tone: "plum", href: "/chinese/hanzi" };
const MORE: T[] = [
  { icon: GraduationCap, title: "Luyện thi", desc: "TOEIC, IELTS, VSTEP, Aptis, HSK", tone: "brand", href: "/exams" },
  { icon: Clapperboard, title: "Khóa học video", desc: "Bài giảng theo chủ đề", tone: "violet", href: "/courses" },
  { icon: School, title: "Lớp học", desc: "Học cùng giáo viên", tone: "ok", href: "/classes" },
  { icon: Route, title: "Lộ trình thi cá nhân", desc: "Đặt mục tiêu và theo từng tuần", tone: "amber", href: "/path" },
];

function Tile({ t, flat }: { t: T; flat?: boolean }) {
  const I = t.icon;
  return (
    <Link href={t.href} className={cn("flex items-center gap-3.5 p-4 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line", !flat && "sm:flex-col sm:items-start sm:p-5")}>
      <span className={cn("flex items-center justify-center size-12 flex-none rounded-[14px]", TONE[t.tone])}>
        <I size={24} aria-hidden />
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[17px] font-bold">{t.title}</span>
        <span className="text-sm text-ink-2 leading-[1.5]">{t.desc}</span>
      </span>
    </Link>
  );
}

export function PracticeHub() {
  const mounted = useMounted();
  const { items, drop } = useResumeStore();
  const { data: courses } = useMyCourses();
  const r = mounted ? items[0] : undefined;
  const zh = courses?.some((c) => c.course.toLang === "zh-Hans");
  return (
    <>
      <PageHead title="Luyện tập" desc="Chọn một kỹ năng, hoặc làm tiếp việc đang dở." />
      {r && (
        <section className="flex items-center flex-wrap justify-between gap-5 p-5 sm:p-7 rounded-[24px] bg-night text-on-night">
          <div className="flex flex-col gap-2 min-w-0 flex-1 min-w-60">
            <span className="text-sm font-semibold text-gold">Đang làm dở</span>
            <h2 className="font-heading tracking-[-0.01em] text-balance text-xl sm:text-[26px] font-bold leading-[1.25]">{r.title}</h2>
            <span className="text-[15px] text-night-2">{r.desc}</span>
          </div>
          <div className="flex items-center gap-2">
            <Btn kind="gold" href={r.href}>
              Làm tiếp
            </Btn>
            <button type="button" aria-label="Bỏ việc đang dở" onClick={() => drop(r.key)} className="flex items-center justify-center size-11 flex-none rounded-[12px] bg-transparent text-night-2 hover:bg-white/10">
              <X size={20} aria-hidden />
            </button>
          </div>
        </section>
      )}
      <div className="grid gap-2.5 sm:gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {(zh ? [...SKILLS, HANZI] : SKILLS).map((t) => (
          <Tile key={t.href} t={t} />
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <H2>Thi và học có người dạy</H2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-2.5 sm:gap-4">
          {MORE.map((t) => (
            <Tile key={t.href} t={t} flat />
          ))}
        </div>
      </div>
    </>
  );
}
