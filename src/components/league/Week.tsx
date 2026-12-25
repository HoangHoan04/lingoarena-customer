"use client";

import { Btn, Card, Chip, ErrorState, GuestGate, H1, H2, KV, Loading, P, RouteLine, SkeletonList } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { engageApi } from "@/services/v2";
import type { League, LeagueMember } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Gem, Share2, Trophy, type LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { LeagueTabs, RankRow, TIERS, leftText, useShare } from "./parts";

function Cut({ icon: Icon, tone, children }: { icon: LucideIcon; tone: "ok" | "bad"; children: string }) {
  return (
    <li className={cn("flex items-center gap-2.5 py-2 px-2.5 sm:px-4 text-sm font-semibold text-center", tone === "ok" ? "text-ok" : "text-bad")}>
      <span className={cn("h-0.5 min-w-0 flex-1", tone === "ok" ? "bg-ok" : "bg-bad")} aria-hidden />
      <Icon size={16} aria-hidden />
      {children}
      <span className={cn("h-0.5 min-w-0 flex-1", tone === "ok" ? "bg-ok" : "bg-bad")} aria-hidden />
    </li>
  );
}

function Board({ l }: { l: League }) {
  const box = useRef<HTMLOListElement>(null);
  // Mở ra là thấy ngay chỗ của mình
  useEffect(() => {
    const el = box.current?.querySelector("[data-me]") as HTMLElement | null;
    if (box.current && el) box.current.scrollTop = el.offsetTop - box.current.clientHeight / 2;
  }, []);
  const out: React.ReactNode[] = [];
  l.members.forEach((m: LeagueMember, i) => {
    if (m.zone === "DOWN" && l.members[i - 1]?.zone !== "DOWN") out.push(<Cut key="down" icon={ArrowDown} tone="bad">Từ đây trở xuống bị xuống hạng</Cut>);
    out.push(<RankRow key={m.userId} rank={m.rank} person={m} me={m.isMe} value={`${m.xp.toLocaleString("vi-VN")} XP`} tone={m.zone === "UP" ? "ok" : m.zone === "DOWN" ? "bad" : undefined} />);
    if (m.zone === "UP" && l.members[i + 1] && l.members[i + 1].zone !== "UP") out.push(<Cut key="up" icon={ArrowUp} tone="ok">Từ đây trở lên được lên hạng</Cut>);
  });
  return (
    <ol ref={box} className="flex flex-col gap-0.5 relative max-h-[640px] overflow-y-auto">
      {out}
    </ol>
  );
}

export function LeaguePage() {
  const q = useQuery({ queryKey: ["league"], queryFn: engageApi.league, refetchInterval: 60_000 });
  const l = q.data;
  const edge = l?.members.find((m) => m.rank === l.promoteCount + 1)?.xp;
  const seat = l?.members.find((m) => m.rank === l.promoteCount)?.xp;
  const up = !!l?.me && l.me.rank <= l.promoteCount;
  return (
    <GuestGate title="Đăng nhập để vào giải tuần">
      {!l?.joined || !l.enabled ? (
        <PageHead title="Giải đấu tuần" />
      ) : (
        <PageHead title={`Hạng ${l.tierName}`} desc={`Còn ${leftText(l.endsAt)}. ${l.nextTierName ? `${l.promoteCount} người đầu lên hạng ${l.nextTierName}.` : "Đây là hạng cao nhất."}`} />
      )}
      <LeagueTabs />
      {q.isPending ? (
        <SkeletonList rows={7} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !l!.enabled ? (
        <div className="flex flex-col items-center text-center gap-5 py-10">
          <span className="flex items-center justify-center size-24 flex-none rounded-full bg-line-2 text-ink-3">
            <Trophy size={46} aria-hidden />
          </span>
          <H1>Bạn đang tắt giải đấu</H1>
          <P className="text-[17px] max-w-110">Nhiệm vụ và đá quý vẫn hoạt động. Muốn thi cùng nhóm 30 người thì bật lại trong Quyền riêng tư.</P>
          <div className="flex items-center flex-wrap justify-center gap-2.5">
            <Btn href="/quests">Xem nhiệm vụ</Btn>
            <Btn kind="sec" href="/profile?tab=privacy">
              Mở Quyền riêng tư
            </Btn>
          </div>
        </div>
      ) : !l!.joined ? (
        <div className="flex flex-col items-center text-center gap-5 py-10">
          <span className="flex items-center justify-center size-24 flex-none rounded-full bg-gold-soft text-gold-deep">
            <Trophy size={46} aria-hidden />
          </span>
          <H1>Học 1 bài để vào giải</H1>
          <P className="text-[17px] max-w-110">Tuần này bạn chưa có XP. Hoàn thành một bài là vào nhóm 30 người cùng hạng {l!.tierName}.</P>
          <Btn href="/learn">Học bài tiếp theo</Btn>
        </div>
      ) : (
        <>
          <section className="p-5 sm:p-6 rounded-[22px] bg-surface border border-line-2">
            <RouteLine total={TIERS.length} current={l!.tier - 1} tone="gold" dot={18} thickness={7} />
            <div className="flex items-center justify-between gap-2.5 pt-2.5 text-[13px] text-ink-2">
              <span>{TIERS[0]}</span>
              <span className="font-bold text-ink text-center">
                Bạn đang ở hạng {l!.tier} trên {TIERS.length}: {l!.tierName}
              </span>
              <span>{TIERS.at(-1)}</span>
            </div>
          </section>
          <TwoCol
            side={
              <>
                <Card className="flex flex-col gap-3.5">
                  <H2>Tuần này của bạn</H2>
                  <KV
                    rows={[
                      ["Hạng", `${l!.me!.rank} trên ${l!.members.length}`],
                      ["XP tuần", l!.me!.xp.toLocaleString("vi-VN")],
                      ...(up && edge !== undefined ? [["Hơn người ngoài nhóm lên hạng", `${l!.me!.xp - edge} XP`] as [string, string]] : !up && seat !== undefined ? [[`Cách top ${l!.promoteCount}`, `${seat - l!.me!.xp + 1} XP`] as [string, string]] : []),
                      ...(l!.lastWeek ? [["Tuần trước", `Hạng ${l!.lastWeek.rank}`] as [string, string]] : []),
                    ]}
                  />
                  <Btn href="/learn">{up ? "Học tiếp để giữ hạng" : "Học tiếp để lên hạng"}</Btn>
                </Card>
                <Card className="flex flex-col gap-2.5">
                  <H2>Thưởng cuối tuần</H2>
                  {l!.rewards.map((g, i) => (
                    <span key={i} className="flex items-center gap-2.5 text-base py-1">
                      <Gem size={18} className="text-violet" aria-hidden />
                      Hạng {i + 1}: {g} đá quý
                    </span>
                  ))}
                </Card>
              </>
            }
          >
            <Card className="p-2 sm:p-4">
              <Board l={l!} />
            </Card>
          </TwoCol>
        </>
      )}
    </GuestGate>
  );
}

const HEAD = { UP: (t: string) => `Lên hạng ${t}`, STAY: (t: string) => `Ở lại hạng ${t}`, DOWN: (t: string) => `Tuần này ở hạng ${t}` };
export function LeagueEnd() {
  const router = useRouter();
  const qc = useQueryClient();
  const share = useShare();
  const q = useQuery({ queryKey: ["league-result"], queryFn: engageApi.leagueResult, staleTime: Infinity });
  const r = q.data;
  useEffect(() => {
    if (q.isSuccess && !r) router.replace("/league");
    if (r) void engageApi.leagueResultSeen().then(() => qc.invalidateQueries({ queryKey: ["learn", "home"] })).catch(() => undefined);
  }, [q.isSuccess, r, router, qc]);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!r) return <Loading className="min-h-dvh" />;
  // Năm hạng quanh hạng mới
  const from = Math.min(Math.max(1, r.toTier - 2), TIERS.length - 4);
  const near = TIERS.slice(from - 1, from + 4);
  return (
    <div className="flex flex-col min-h-dvh w-full max-w-130 mx-auto bg-ground">
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6">
        <div className="w-full px-2.5">
          <RouteLine total={5} current={r.toTier - from} tone="gold" dot={22} thickness={8} />
          <div className="flex items-center justify-between gap-1 pt-2.5 text-[13px] font-semibold">
            {near.map((t) => (
              <span key={t} className={cn(t === r.toTierName ? "text-ink" : "text-ink-3")}>
                {t}
              </span>
            ))}
          </div>
        </div>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[38px] font-extrabold leading-[1.1]">{HEAD[r.result](r.toTierName)}</h1>
        <P className="text-[17px]">
          Bạn về thứ {r.rank} trên {r.size} người với {r.xp.toLocaleString("vi-VN")} XP.
        </P>
        {r.gems > 0 && <Chip tone="gold">+{r.gems} đá quý</Chip>}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7">
        <Btn block size={56} href="/league">
          Vào giải tuần mới
        </Btn>
        <Btn block kind="sec" icon={Share2} onClick={() => void share(`Mình về thứ ${r.rank} trên ${r.size} trong giải tuần LingoArena.`)}>
          Chia sẻ
        </Btn>
      </footer>
    </div>
  );
}
