"use client";

import { Av, Bar, Btn, Card, ErrorState, GuestGate, H2, IconBtn, ListRow, SkeletonList, Stat } from "@/components/kit";
import { BadgeFace, useShare } from "@/components/league/parts";
import { SWATCH } from "@/components/league/Quests";
import { CourseBadge, courseName, TwoCol } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { engageApi, meApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { MeStats, SkillCode } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { Award, ChevronRight, CreditCard, GraduationCap, LifeBuoy, NotebookPen, School, Settings, Share2, Users } from "lucide-react";
import { SettingsTabs, type SettingsTab } from "./Settings";

const SKILL: Record<SkillCode, [string, string, string]> = {
  VOCABULARY: ["Từ vựng", "Mỗi ngày ôn 10 thẻ trong Ôn tập.", "/review"],
  GRAMMAR: ["Ngữ pháp", "Mỗi ngày làm một chủ điểm ngắn.", "/ngu-phap"],
  LISTENING: ["Nghe", "Mỗi ngày nghe chép 5 câu.", "/listening"],
  SPEAKING: ["Nói", "Mỗi ngày thử 5 câu phát âm.", "/practice/pronunciation"],
  READING: ["Đọc", "Mỗi ngày đọc một bài ngắn.", "/reading"],
  WRITING: ["Viết", "Mỗi tuần viết một đoạn và nhờ AI góp ý.", "/writing"],
};
const PLAN = { FREE: "Miễn phí", PLUS: "Plus", PRO: "Pro" } as const;
const n = (x: number) => x.toLocaleString("vi-VN");

/** 26 tuần gần nhất, mỗi cột một tuần từ thứ Hai tới Chủ nhật. */
function Heatmap({ data, days }: { data: MeStats["heatmap"]; days: number }) {
  const xp = new Map(data.map((d) => [d.date, d]));
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) - 25 * 7);
  const cells = Array.from({ length: 182 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { key, d, xp: xp.get(key)?.xp ?? 0, future: d > today };
  });
  return (
    <svg role="img" aria-label={`Ngày học trong 26 tuần gần nhất, ${days} ngày có học`} viewBox="0 0 439 115" width="100%">
      {cells.map((c, i) =>
        c.future ? null : (
          <rect
            key={c.key}
            x={Math.floor(i / 7) * 17}
            y={(i % 7) * 17}
            width="13"
            height="13"
            rx="3"
            fill={c.xp ? "var(--brand)" : "var(--line-2)"}
            fillOpacity={c.xp ? (c.xp < 15 ? 0.3 : c.xp < 30 ? 0.5 : c.xp < 60 ? 0.75 : 1) : 1}
          >
            <title>{`${c.d.getDate()}/${c.d.getMonth() + 1}: ${c.xp ? `${c.xp} XP` : "không học"}`}</title>
          </rect>
        ),
      )}
    </svg>
  );
}

function Overview() {
  const { user } = useAuthStore();
  const share = useShare();
  const q = useQuery({ queryKey: ["me", "stats"], queryFn: meApi.stats });
  const shop = useQuery({ queryKey: ["shop"], queryFn: engageApi.shop, retry: false, staleTime: 5 * 60_000 });
  if (q.isPending) return <SkeletonList rows={6} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const d = q.data;
  const joined = new Date(d.joinedAt);
  const frame = SWATCH[shop.data?.equipped.avatarFrame ?? ""]?.[1];
  const scored = d.skills.filter((k) => k.score != null);
  const weak = scored.length > 1 ? scored.reduce((a, b) => (b.score! < a.score! ? b : a)) : null;
  const go = <ChevronRight size={18} className="text-ink-3" aria-hidden />;
  const orgs = d.organizations.map((o) => o.name).join(", ");
  return (
    <>
      <div className="flex items-center flex-wrap gap-4 sm:gap-5 sm:p-7 sm:rounded-[24px] sm:bg-surface sm:border sm:border-line-2">
        <span className={cn("rounded-full flex-none", frame && "p-1.5")} style={frame ? { background: frame } : undefined}>
          <Av name={d.person.name} src={d.person.avatarUrl ?? user?.avatarUrl} size={frame ? 80 : 88} tone="violet" />
        </span>
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 min-w-40">
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[26px] sm:text-[32px] font-extrabold leading-[1.15]">{d.person.name}</h1>
          <span className="text-[15px] text-ink-2 leading-[1.5]">
            Học từ tháng {joined.getMonth() + 1}, {joined.getFullYear()}. Mã kết bạn {d.friendCode}
          </span>
        </div>
        <div className="flex items-center gap-2.5 max-sm:hidden">
          <Btn kind="sec" icon={Share2} onClick={() => void share(`Kết bạn với mình trên LingoArena, mã của mình là ${d.friendCode}.`, "/friends?add=1")}>
            Chia sẻ
          </Btn>
          <Btn kind="sec" icon={Settings} href="/profile?tab=info">
            Cài đặt
          </Btn>
        </div>
        <IconBtn icon={Settings} label="Cài đặt" href="/profile?tab=info" outlined className="sm:hidden" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat label="Chuỗi ngày" value={`${n(d.streak)} ngày`} hint={d.longestStreak > d.streak ? `Dài nhất ${d.longestStreak}` : undefined} />
        <Stat label="Tổng XP" value={n(d.totalXp)} />
        <Stat label="Từ nhớ chắc" value={n(d.strongItems)} hint={d.wordsLearned > d.strongItems ? `Đã học ${n(d.wordsLearned)}` : undefined} />
        <Stat label="Đề đã làm" value={n(d.examsTaken)} />
      </div>
      <TwoCol
        side={
          <>
            <Card className="flex flex-col gap-3.5 max-sm:hidden">
              <div className="flex items-center justify-between">
                <H2>Huy hiệu</H2>
                <Btn kind="txt" size={44} href="/achievements">
                  Tất cả
                </Btn>
              </div>
              {d.badges.length ? (
                <div className="flex items-center flex-wrap gap-3.5">
                  {d.badges.slice(0, 5).map((b) => (
                    <span key={b.code} title={b.title}>
                      <BadgeFace badge={{ ...b, earnedAt: b.earnedAt ?? d.joinedAt }} size={52} />
                      <span className="sr-only">{b.title}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[15px] text-ink-2 leading-[1.5]">Chưa có huy hiệu nào. Xem cách nhận ở trang Huy hiệu.</p>
              )}
            </Card>
            <Card className="flex flex-col gap-3.5 max-sm:hidden">
              <div className="flex items-center justify-between">
                <H2>Bạn bè</H2>
                <Btn kind="txt" size={44} href="/friends">
                  {d.friendCount ? `${d.friendCount} người` : "Thêm bạn"}
                </Btn>
              </div>
              {d.friends.length ? (
                <div className="flex items-center gap-2">
                  {d.friends.slice(0, 6).map((f) => (
                    <span key={f.userId} title={f.name}>
                      <Av name={f.name} src={f.avatarUrl} size={44} />
                      <span className="sr-only">{f.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[15px] text-ink-2 leading-[1.5]">Có bạn học cùng thì dễ giữ nhịp hơn.</p>
              )}
            </Card>
            <Card className="py-2 sm:py-2">
              <span className="sm:hidden contents">
                <ListRow icon={Award} tone="gold" title="Huy hiệu" desc={`${d.badges.length} đã nhận`} right={go} href="/achievements" />
                <ListRow icon={Users} tone="ok" title="Bạn bè" desc={`${d.friendCount} người`} right={go} href="/friends" />
              </span>
              <ListRow icon={GraduationCap} title="Lịch sử thi" desc={d.examsTaken ? `${d.examsTaken} đề` : "Chưa thi đề nào"} right={go} href="/practice/history" />
              <ListRow icon={NotebookPen} tone="violet" title="Sổ tay từ vựng" desc={`${n(d.notebookCount)} từ`} right={go} href="/vocabulary/notebook" />
              <ListRow icon={School} tone="ok" title="Lớp và tổ chức" desc={orgs || "Vào lớp bằng mã của giáo viên"} right={go} href="/classes" />
              <span className="sm:hidden contents">
                <ListRow icon={CreditCard} tone="violet" title="Gói đăng ký" desc={PLAN[d.plan]} right={go} href="/profile?tab=subscription" />
                <ListRow icon={LifeBuoy} tone="amber" title="Trợ giúp" right={go} href="/support" />
              </span>
            </Card>
          </>
        }
      >
        <Card className="flex flex-col gap-4.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <H2>26 tuần gần đây</H2>
            <span className="text-[15px] text-ink-2">{d.activeDays26w} ngày có học</span>
          </div>
          <Heatmap data={d.heatmap} days={d.activeDays26w} />
        </Card>
        <Card className="flex flex-col gap-1.5">
          <H2>Khóa đang học</H2>
          {d.courses.length ? (
            d.courses.map((c) => (
              <Link key={c.course.id} href="/learn" className="flex items-center gap-4 py-3 no-underline text-ink [&:not(:last-child)]:border-b border-line-2">
                <CourseBadge toLang={c.course.toLang} size={46} />
                <span className="flex flex-col gap-2 min-w-0 flex-1">
                  <span className="flex items-center justify-between flex-wrap gap-1">
                    <b className="text-base">{courseName(c.course.toLang)}</b>
                    <span className="text-sm text-ink-2">{c.currentUnit ? `${c.currentUnit.sectionLevel}, đơn vị ${c.currentUnit.order} trên ${c.unitCount}` : `${c.completedUnits} trên ${c.unitCount} đơn vị`}</span>
                  </span>
                  <Bar value={c.unitCount ? (c.completedUnits / c.unitCount) * 100 : 0} tone={c.course.toLang === "zh-Hans" ? "plum" : "brand"} label={`Đã xong ${c.completedUnits} trên ${c.unitCount} đơn vị`} />
                </span>
              </Link>
            ))
          ) : (
            <div className="flex flex-col gap-3.5 pt-1">
              <p className="text-[15px] text-ink-2 leading-[1.5]">Bạn chưa chọn khóa nào. Mất khoảng 2 phút để chọn ngôn ngữ và mục tiêu.</p>
              <Btn size={44} href="/start/language" className="self-start">
                Chọn khóa
              </Btn>
            </div>
          )}
        </Card>
        <Card>
          <H2>Kỹ năng</H2>
          <div className="flex flex-col gap-3.5 pt-3.5">
            {d.skills.map((k) => (
              <div key={k.code} className="flex items-center gap-3.5">
                <span className="w-24 text-[15px] flex-none">{SKILL[k.code][0]}</span>
                <Bar value={k.score ?? 0} tone={k.score != null && k.score < 50 ? "amber" : "brand"} h={10} label={SKILL[k.code][0]} className="flex-1" />
                <b className="w-7 text-right tabular-nums text-[15px]">{k.score ?? 0}</b>
              </div>
            ))}
          </div>
          {weak ? (
            <p className="text-[15px] text-ink-2 pt-3.5 leading-[1.5]">
              {SKILL[weak.code][0]} đang yếu nhất.{" "}
              <Link href={SKILL[weak.code][2]} className="text-brand font-semibold">
                {SKILL[weak.code][1]}
              </Link>
            </p>
          ) : (
            <p className="text-[15px] text-ink-2 pt-3.5 leading-[1.5]">Điểm hiện ra sau khi bạn làm vài bài ở mỗi kỹ năng.</p>
          )}
        </Card>
      </TwoCol>
    </>
  );
}

const TABS: SettingsTab[] = ["info", "learning", "privacy", "security", "subscription"];

export function Profile({ tab }: { tab?: string }) {
  const t = TABS.find((x) => x === tab);
  return <GuestGate title="Đăng nhập để xem hồ sơ">{t ? <SettingsTabs tab={t} /> : <Overview />}</GuestGate>;
}
