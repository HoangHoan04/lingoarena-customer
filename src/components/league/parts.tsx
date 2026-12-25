"use client";

import { Av, Bar } from "@/components/kit";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores/useToastStore";
import type { Badge, Person } from "@/types/v2";
import { Award, BookOpen, Dumbbell, Flag, Flame, GraduationCap, HeartHandshake, Languages, Layers, Mic, Moon, Repeat, Star, Swords, Trophy, Zap, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const TABS = [
  ["/league", "Giải tuần"],
  ["/quests", "Nhiệm vụ"],
  ["/friends", "Bạn bè"],
  ["/arena", "Đấu trường 1v1"],
  ["/leaderboard", "Bảng xếp hạng"],
];
export function LeagueTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Giải đấu và bạn bè" className="flex items-center border-b border-line overflow-x-auto [scrollbar-width:none] flex-none">
      {TABS.map(([href, label]) => {
        const on = path === href;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("flex items-center flex-none h-12 px-4 no-underline text-base whitespace-nowrap border-b-3", on ? "border-brand text-brand font-bold" : "border-transparent text-ink-2 font-medium")}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export const TIERS = ["Đồng", "Bạc", "Vàng", "Ngọc bích", "Hồng ngọc", "Lam ngọc", "Tím", "Trân châu", "Hắc ngọc", "Kim cương"];

/** Còn bao lâu tới một mốc: "2 ngày 4 giờ", "5 giờ", "12 phút". */
export function leftText(at?: string | null) {
  const m = Math.max(0, Math.round((+new Date(at ?? 0) - Date.now()) / 60000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  return d ? `${d} ngày${h ? ` ${h} giờ` : ""}` : h ? `${h} giờ` : `${m} phút`;
}
export function agoText(at: string) {
  const m = Math.max(0, Math.round((Date.now() - +new Date(at)) / 60000));
  if (m < 2) return "Vừa xong";
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
  if (m < 2880) return "Hôm qua";
  return m < 10080 ? `${Math.floor(m / 1440)} ngày trước` : new Date(at).toLocaleDateString("vi-VN");
}

export function RankRow({ rank, person, value, me, tone }: { rank: number; person: Person; value: ReactNode; me?: boolean; tone?: "ok" | "bad" }) {
  const body = (
    <>
      <span className={cn("min-w-7 text-center text-base font-bold tabular-nums", tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : "text-ink-3")}>{rank}</span>
      <Av name={person.name} src={person.avatarUrl} size={38} />
      <span className={cn("min-w-0 flex-1 min-w-0 truncate text-base", me ? "font-bold" : "font-medium")}>
        {person.name}
        {me && " (bạn)"}
      </span>
      <span className="text-base font-semibold tabular-nums whitespace-nowrap">{value}</span>
    </>
  );
  const cls = cn("flex items-center gap-3 sm:gap-3.5 h-15 px-2.5 sm:px-4 rounded-[14px] text-ink no-underline");
  return (
    <li data-me={me || undefined} className={cn("rounded-[14px]", me && "bg-brand-soft")}>
      {person.username && !me ? (
        <Link href={`/u/${person.username}`} className={`${cls} hover:bg-ground`}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

type Look = [LucideIcon, string];
const LOOK: [RegExp, Look][] = [
  [/streak|chuỗi|ngày liền/i, [Flame, "gold"]],
  [/word|từ/i, [BookOpen, "brand"]],
  [/speak|nói/i, [Mic, "ok"]],
  [/league|giải/i, [Trophy, "amber"]],
  [/arena|trận|thắng/i, [Swords, "bad"]],
  [/hanzi|chữ hán|char/i, [Languages, "plum"]],
  [/exam|đề thi|thi/i, [GraduationCap, "violet"]],
  [/pair|đôi|friend/i, [HeartHandshake, "ok"]],
  [/early|sớm|trước/i, [Moon, "brand"]],
  [/unit|đơn vị|phần|lesson|bài/i, [Flag, "violet"]],
  [/review|ôn/i, [Repeat, "violet"]],
  [/point|xp|điểm|level|cấp/i, [Star, "gold"]],
];
const ICONS: Record<string, LucideIcon> = { flame: Flame, "book-open": BookOpen, mic: Mic, trophy: Trophy, swords: Swords, languages: Languages, "graduation-cap": GraduationCap, "heart-handshake": HeartHandshake, moon: Moon, flag: Flag, repeat: Repeat, star: Star, zap: Zap, layers: Layers, dumbbell: Dumbbell };
const FILL: Record<string, string> = { gold: "bg-gold text-ink-fixed", brand: "bg-brand text-on-brand", ok: "bg-ok text-on-brand", amber: "bg-amber text-on-brand", bad: "bg-bad text-on-brand", plum: "bg-plum text-on-brand", violet: "bg-violet text-on-brand" };
const badgeLook = (b: Badge): Look => {
  const x = b as Badge & { icon?: string; color?: string };
  const auto = LOOK.find(([r]) => r.test(`${b.code} ${b.category ?? ""} ${b.title}`))?.[1] ?? ([Award, "brand"] as Look);
  return [ICONS[x.icon ?? ""] ?? auto[0], FILL[x.color ?? ""] ? x.color! : auto[1]];
};
export function BadgeFace({ badge, size = 72 }: { badge: Badge; size?: number }) {
  const [Icon, tone] = badgeLook(badge);
  const on = !!badge.earnedAt;
  return (
    <span aria-hidden style={{ width: size, height: size }} className={cn("flex items-center justify-center rounded-full flex-none", on ? FILL[tone] : "bg-line-2 text-ink-3 border-3 border-dashed border-mute")}>
      {badge.iconUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={badge.iconUrl} alt="" style={{ width: size * 0.55 }} className={cn(!on && "grayscale opacity-60")} />
      ) : (
        <Icon size={Math.round(size * 0.45)} />
      )}
    </span>
  );
}

export function useShare() {
  const toast = useToastStore((s) => s.addToast);
  return async (text: string, path = "") => {
    const url = `${location.origin}${path}`;
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast("Đã chép nội dung, bạn dán để chia sẻ.", "success");
    } catch {
      /* người dùng đóng bảng chia sẻ */
    }
  };
}
export const Meter = ({ value, max, tone = "gold", h = 10, label }: { value: number; max: number; tone?: "gold" | "ok" | "amber" | "violet"; h?: number; label?: string }) => <Bar value={max ? (value / max) * 100 : 0} tone={tone} h={h} label={label} />;
