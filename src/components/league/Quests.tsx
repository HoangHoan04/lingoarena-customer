"use client";

import { Buddy } from "@/components/cast/Buddy";
import { MilestoneArt, ShareCardBtn } from "@/components/cast/MilestoneView";
import { MILESTONES, type Milestone } from "@/components/cast/milestones";
import { Av, Btn, Card, ErrorState, GuestGate, H2, IconBtn, ListRow, Loading, Modal, P, SkeletonList, errorMessage } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { qk, useHome } from "@/hooks/useLearn";
import { setAppIcon } from "@/lib/app-icon";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { engageApi, friendsApi, meApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Badge, Quest, QuestBoard, Shop, ShopItem } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, Flag, Frame, Gem, Gift, Headphones, Layers, ListChecks, Mic, Palette, Snowflake, Target, Trophy, Zap, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { BadgeFace, LeagueTabs, Meter, leftText } from "./parts";

const LOOK: Record<string, [LucideIcon, string]> = {
  ACCURACY_90: [Target, "bg-ok-soft text-ok"],
  REVIEW_CARDS: [Layers, "bg-violet-soft text-violet"],
  LISTENING: [Headphones, "bg-brand-soft text-brand"],
  SPEAKING: [Mic, "bg-brand-soft text-brand"],
  LESSONS: [Flag, "bg-amber-soft text-amber"],
  XP: [Zap, "bg-gold-soft text-gold-deep"],
  DAILY_QUESTS: [ListChecks, "bg-ok-soft text-ok"],
};
const look = (m: string) => LOOK[m] ?? LOOK.XP;

function useClaim() {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  return useMutation({
    mutationFn: (id: string) => engageApi.claimQuest(id),
    onSuccess: (r) => {
      toast(`Đã nhận ${r.gems} đá quý. Bạn có ${r.balance.toLocaleString("vi-VN")}.`, "success");
      void qc.invalidateQueries({ queryKey: ["quests"] });
      void qc.invalidateQueries({ queryKey: qk.home });
      void qc.invalidateQueries({ queryKey: ["shop"] });
    },
    onError: (e) => toast(errorMessage(e, "Chưa nhận được thưởng."), "error"),
  });
}

function QuestRow({ q, claim }: { q: Quest; claim: ReturnType<typeof useClaim> }) {
  const [Icon, tone] = look(q.metric);
  const done = q.status !== "ACTIVE";
  return (
    <div className="flex items-center gap-3.5 sm:gap-4 py-4 border-b border-line-2 last:border-0">
      <span className={cn("flex items-center justify-center size-12 flex-none rounded-[14px] flex-none", tone)}>
        <Icon size={23} aria-hidden />
      </span>
      <div className="flex flex-col gap-2 min-w-0 flex-1 min-w-0">
        <span className="flex items-center justify-between gap-2">
          <b className="text-base font-semibold">{q.title}</b>
          <span className="text-sm tabular-nums text-ink-2">
            {Math.min(q.progress, q.target)}/{q.target}
          </span>
        </span>
        <Meter value={q.progress} max={q.target} tone={done ? "ok" : "gold"} label={q.title} />
      </div>
      {q.status === "COMPLETED" ? (
        <Btn kind="gold" size={44} loading={claim.isPending && claim.variables === q.id} onClick={() => claim.mutate(q.id)}>
          Nhận {q.rewardGems}
        </Btn>
      ) : (
        <span className={cn("flex items-center gap-1.5 text-[15px] font-bold min-w-16 justify-end", done && "text-ok")}>
          {done ? <Check size={18} aria-label="Đã nhận" /> : <Gem size={17} className="text-violet" aria-hidden />}
          {q.rewardGems}
        </span>
      )}
    </div>
  );
}

function PairModal({ open, onClose, busy }: { open: boolean; onClose: () => void; busy: boolean }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const friends = useQuery({ queryKey: ["friends"], queryFn: friendsApi.list, enabled: open });
  const invite = useMutation({
    mutationFn: engageApi.invitePair,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["quests"] });
      toast("Đã gửi lời mời. Bạn ấy có 24 giờ để nhận lời.", "success");
      onClose();
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được lời mời."), "error"),
  });
  const list = friends.data?.friends.filter((f) => !f.isMe) ?? [];
  return (
    <Modal open={open} onClose={onClose} title="Chọn bạn đồng hành" width={440}>
      <P className="text-base">Hai người cùng gom XP trước tối Chủ nhật.</P>
      {friends.isPending ? (
        <SkeletonList rows={3} />
      ) : !list.length ? (
        <div className="flex flex-col gap-3.5 items-start">
          <P>Bạn chưa có bạn nào trên LingoArena.</P>
          <Btn href="/friends?add=1">Thêm bạn</Btn>
        </div>
      ) : (
        <div className="max-h-96 overflow-y-auto">
          {list.map((f) => (
            <div key={f.userId} className="flex items-center gap-3.5 py-3 border-b border-line-2 last:border-0">
              <Av name={f.name} src={f.avatarUrl} />
              <span className="min-w-0 flex-1 min-w-0 truncate text-base font-semibold">{f.name}</span>
              <Btn kind="sec" size={44} disabled={busy || invite.isPending} loading={invite.isPending && invite.variables === f.userId} onClick={() => invite.mutate(f.userId)}>
                Mời
              </Btn>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function Pair({ b }: { b: QuestBoard }) {
  const [ask, setAsk] = useState(false);
  const me = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const claim = useClaim();
  const respond = useMutation({
    mutationFn: (v: [string, boolean]) => engageApi.respondPair(...v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quests"] }),
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const p = b.pair;
  const sum = p ? Math.min(p.target, p.progress) : 0;
  return (
    <Card className="flex flex-col gap-3.5">
      <H2>Nhiệm vụ đôi</H2>
      {p && p.status !== "INVITED" ? (
        <>
          <div className="flex items-center gap-3">
            <Av name={me?.displayName || me?.name} src={me?.avatarUrl} tone="violet" />
            <Av name={p.partner?.name} src={p.partner?.avatarUrl} />
            <span className="text-[15px] leading-[1.5] min-w-0 flex-1">{p.title}</span>
          </div>
          <Meter value={sum} max={p.target} tone="ok" h={12} label="Nhiệm vụ đôi" />
          <span className="text-sm text-ink-2">
            {sum} trên {p.target}
            {p.partner && `, ${p.partner.name} góp ${p.partner.progress}`}
          </span>
          {p.status === "COMPLETED" && (
            <Btn kind="gold" loading={claim.isPending} onClick={() => claim.mutate(p.id)}>
              Nhận {p.rewardGems} đá quý
            </Btn>
          )}
        </>
      ) : p ? (
        <P>Đã mời {p.partner?.name}. Lời mời có hạn 24 giờ.</P>
      ) : b.pairInvites.length ? null : (
        <>
          <P>Rủ một người bạn cùng gom XP trong tuần, cả hai cùng nhận thưởng.</P>
          <Btn kind="sec" onClick={() => setAsk(true)}>
            Mời bạn
          </Btn>
        </>
      )}
      {(!p || p.status === "INVITED") &&
        b.pairInvites.map((x) => (
          <div key={x.id} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Av name={x.from.name} src={x.from.avatarUrl} />
              <span className="text-[15px] leading-[1.5] min-w-0 flex-1">
                <b>{x.from.name}</b> rủ bạn: {x.title}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Btn size={44} className="flex-1" disabled={respond.isPending} onClick={() => respond.mutate([x.id, true])}>
                Đồng ý
              </Btn>
              <Btn size={44} kind="sec" className="flex-1" disabled={respond.isPending} onClick={() => respond.mutate([x.id, false])}>
                Từ chối
              </Btn>
            </div>
          </div>
        ))}
      <PairModal open={ask} onClose={() => setAsk(false)} busy={!!p} />
    </Card>
  );
}

export function QuestsPage() {
  const q = useQuery({ queryKey: ["quests"], queryFn: engageApi.quests });
  const claim = useClaim();
  const b = q.data;
  return (
    <GuestGate title="Đăng nhập để nhận nhiệm vụ">
      <PageHead title="Nhiệm vụ" />
      <LeagueTabs />
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <TwoCol
          side={
            <>
              {b!.monthly && (
                <Card className="flex flex-col gap-3.5">
                  <H2>Tháng {new Date().getMonth() + 1}</H2>
                  <P>{b!.monthly.title}</P>
                  <div className="flex items-center justify-between text-[15px] font-semibold">
                    <span>
                      {Math.min(b!.monthly.progress, b!.monthly.target)} trên {b!.monthly.target}
                    </span>
                    <span className="flex items-center gap-2">
                      <Gift size={22} aria-hidden />
                      {b!.monthly.rewardGems}
                    </span>
                  </div>
                  <Meter value={b!.monthly.progress} max={b!.monthly.target} h={14} label="Nhiệm vụ tháng" />
                  {b!.monthly.status === "COMPLETED" && (
                    <Btn kind="gold" loading={claim.isPending} onClick={() => claim.mutate(b!.monthly!.id)}>
                      Nhận {b!.monthly.rewardGems} đá quý
                    </Btn>
                  )}
                </Card>
              )}
              <Pair b={b!} />
            </>
          }
        >
          <Card className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2.5">
              <H2>Hôm nay</H2>
              {b!.daily[0] && <span className="text-[15px] text-ink-2">Còn {leftText(b!.daily[0].endsAt)}</span>}
            </div>
            {b!.daily.map((x) => (
              <QuestRow key={x.id} q={x} claim={claim} />
            ))}
            {!b!.daily.length && <P className="py-3">Hôm nay chưa có nhiệm vụ. Bạn cứ học tiếp, XP vẫn được tính.</P>}
          </Card>
        </TwoCol>
      )}
    </GuestGate>
  );
}

export function Badges() {
  const q = useQuery({ queryKey: ["badges"], queryFn: engageApi.achievements });
  const [open, setOpen] = useState<Badge | null>(null);
  return (
    <GuestGate title="Đăng nhập để xem huy hiệu">
      <PageHead back="/profile" title="Huy hiệu" desc={q.data ? `Đã có ${q.data.earned} trên ${q.data.total}.` : undefined} />
      {q.isPending ? (
        <SkeletonList rows={3} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Card className="p-5 sm:p-8">
          <div className="grid gap-x-4 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(104px,1fr))] sm:[grid-template-columns:repeat(auto-fill,minmax(130px,1fr))]">
            {[...q.data.items].sort((a, b) => Number(!!b.earnedAt) - Number(!!a.earnedAt)).map((b) => (
              <button key={b.id} type="button" onClick={() => setOpen(b)} className={cn("flex flex-col items-center text-center gap-2.5 p-1.5 rounded-[16px] hover:bg-ground", b.earnedAt ? "text-ink" : "text-ink-3")}>
                <BadgeFace badge={b} />
                <span className="text-sm font-semibold leading-[1.35]">{b.title}</span>
                {!b.earnedAt && <span className="sr-only">Chưa đạt</span>}
              </button>
            ))}
          </div>
          {!q.data.items.length && <P>Chưa có huy hiệu nào được mở.</P>}
        </Card>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""} width={400}>
        {open && (
          <div className="flex flex-col items-center text-center gap-4">
            <BadgeFace badge={open} size={112} />
            <P className="text-base">{open.description}</P>
            {open.earnedAt ? (
              <span className="text-[15px] font-semibold text-ok">Đạt ngày {new Date(open.earnedAt).toLocaleDateString("vi-VN")}</span>
            ) : (
              <div className="flex flex-col gap-2 w-full">
                <Meter value={open.progress} max={open.target} h={12} label={open.title} />
                <span className="text-sm text-ink-2 tabular-nums">
                  {Math.min(open.progress, open.target)} trên {open.target}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </GuestGate>
  );
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function StreakPage() {
  const [card, setCard] = useState<Milestone | null>(null);
  const [m, setM] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const month = iso(m).slice(0, 7);
  const q = useQuery({ queryKey: ["streak", month], queryFn: () => engageApi.streak(month), placeholderData: (v) => v });
  const s = q.data;
  const now = iso(new Date());
  const map = new Map(s?.days.map((d) => [d.date.slice(0, 10), d]));
  const won = MILESTONES.filter((x) => (s?.longest ?? 0) >= x.days);
  const lead = (m.getDay() + 6) % 7;
  const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const go = (d: number) => setM(new Date(m.getFullYear(), m.getMonth() + d, 1));
  return (
    <GuestGate title="Đăng nhập để giữ chuỗi ngày học">
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <PageHead back="/learn" title={s!.current ? `${s!.current} ngày liền` : "Chuỗi ngày học"} desc={s!.longest ? `Kỷ lục của bạn là ${s!.longest} ngày.` : "Học một bài hôm nay là bắt đầu chuỗi."} />
          <TwoCol
            side={
              <>
                <Card className="flex flex-col gap-3.5">
                  <H2>Đóng băng chuỗi</H2>
                  <P className="text-base">
                    Lỡ một ngày, chuỗi vẫn giữ. Bạn có {s!.freezes} trên {s!.maxFreezes}.
                  </P>
                  {s!.freezes < s!.maxFreezes && (
                    <Btn kind="sec" icon={Snowflake} href="/shop">
                      Thêm lượt, {s!.freezePrice} đá quý
                    </Btn>
                  )}
                </Card>
                {won.length > 0 && (
                  <Card className="flex flex-col gap-3.5">
                    <H2>Mốc đã qua</H2>
                    <div className="flex items-center flex-wrap gap-2.5">
                      {won.map((x) => (
                        <Btn key={x.days} kind="sec" size={44} onClick={() => setCard(x)}>
                          Thẻ {x.days} ngày
                        </Btn>
                      ))}
                    </div>
                  </Card>
                )}
                {s!.nextMilestone && (
                  <Card className="flex flex-col gap-3.5">
                    <H2>Mốc tiếp theo</H2>
                    <P className="text-base">
                      {s!.nextMilestone.days} ngày: thêm {s!.nextMilestone.gems} đá quý
                    </P>
                    <Meter value={s!.current} max={s!.nextMilestone.days} h={12} label="Tới mốc tiếp theo" />
                  </Card>
                )}
              </>
            }
          >
            <Card className="flex flex-col gap-4.5">
              <div className="flex items-center justify-between">
                <IconBtn icon={ChevronLeft} label="Tháng trước" onClick={() => go(-1)} />
                <H2>
                  Tháng {m.getMonth() + 1}, {m.getFullYear()}
                </H2>
                <IconBtn icon={ChevronRight} label="Tháng sau" disabled={month >= now.slice(0, 7)} onClick={() => go(1)} />
              </div>
              <div className={cn("grid grid-cols-7 gap-1 sm:gap-2 text-center", q.isPlaceholderData && "opacity-50")}>
                {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => (
                  <span key={x} className="text-sm text-ink-3 font-semibold py-1">
                    {x}
                  </span>
                ))}
                {Array.from({ length: lead }, (_, i) => (
                  <span key={`x${i}`} />
                ))}
                {Array.from({ length: n }, (_, i) => {
                  const key = `${month}-${String(i + 1).padStart(2, "0")}`;
                  const d = map.get(key);
                  return (
                    <span
                      key={key}
                      aria-label={`Ngày ${i + 1}${d?.studied ? `, có học, ${d.xp} XP` : d?.frozen ? ", đóng băng chuỗi" : ""}`}
                      className={cn("flex items-center justify-center h-10 sm:h-11.5 rounded-[12px] text-[15px] font-semibold tabular-nums", d?.studied ? "bg-gold text-ink-fixed" : d?.frozen ? "bg-brand-soft text-brand" : key > now ? "text-ink-3" : "text-ink-2", key === now && "outline-3 outline-ink")}
                    >
                      {d?.frozen && !d.studied ? <Snowflake size={18} aria-hidden /> : i + 1}
                    </span>
                  );
                })}
              </div>
              <div className="flex items-center flex-wrap gap-4.5 text-sm text-ink-2">
                <span className="flex items-center gap-2">
                  <span className="size-4 flex-none rounded-[5px] bg-gold" aria-hidden />
                  Có học
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-4 flex-none rounded-[5px] bg-brand-soft" aria-hidden />
                  Đóng băng chuỗi
                </span>
              </div>
            </Card>
          </TwoCol>
          <Modal open={!!card} onClose={() => setCard(null)} title={card?.title ?? "Mốc chuỗi ngày"} width={460}>
            {card && (
              <>
                <MilestoneArt m={card} />
                <ShareCardBtn m={card} kind="gold" />
              </>
            )}
          </Modal>
        </>
      )}
    </GuestGate>
  );
}

export function StreakLost() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: home } = useHome();
  const [prev, setPrev] = useState<number>();
  const lost = home?.notices.streakLost?.previous;
  const stats = useQuery({ queryKey: ["me-stats"], queryFn: meApi.stats });
  useEffect(() => {
    if (!home || prev !== undefined) return;
    if (lost === undefined) return router.replace("/learn");
    setPrev(lost);
    void engageApi.streakLostSeen().then(() => qc.invalidateQueries({ queryKey: qk.home })).catch(() => undefined);
  }, [home, lost, prev, qc, router]);
  if (prev === undefined) return <Loading className="min-h-dvh" />;
  const words = stats.data?.wordsLearned;
  const due = home?.due.count ?? 0;
  return (
    <div className="flex flex-col min-h-dvh w-full max-w-130 mx-auto bg-ground">
      <main className="flex flex-col items-center justify-center text-center gap-5 min-w-0 flex-1 p-6">
        <Buddy who="nghe" mood="covu" size={168} />
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[32px] font-extrabold leading-[1.15]">Bắt đầu lại từ hôm nay</h1>
        <P className="text-[17px]">
          Chuỗi {prev} ngày đã dừng.{words ? ` ${words} từ bạn học vẫn còn nguyên${due ? `, ${due} thẻ đang chờ ôn` : ""}.` : " Những gì bạn đã học vẫn còn nguyên."}
        </P>
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7">
        <Btn block size={56} href="/learn">
          Học một bài ngắn
        </Btn>
        <Btn block kind="sec" href="/review/quick">
          Ôn nhanh 5 thẻ
        </Btn>
      </footer>
    </div>
  );
}

const ITEM: Record<ShopItem["code"], [LucideIcon, string]> = {
  STREAK_FREEZE: [Snowflake, "bg-brand-soft text-brand"],
  XP_BOOST: [Zap, "bg-gold-soft text-gold-deep"],
  AVATAR_FRAME: [Frame, "bg-violet-soft text-violet"],
  APP_ICON: [Palette, "bg-plum-soft text-plum"],
};
export const SWATCH: Record<string, [string, string]> = {
  navy: ["Xanh đậm", "#2b417e"],
  gold: ["Vàng", "#ffb71b"],
  plum: ["Mận", "#8c2f5e"],
  jade: ["Ngọc bích", "#0b7264"],
  ruby: ["Hồng ngọc", "#b5382a"],
  sapphire: ["Lam ngọc", "#2f6fd0"],
  pearl: ["Trân châu", "#c9cfdf"],
  onyx: ["Hắc ngọc", "#17203a"],
  light: ["Sáng", "#ffffff"],
  dark: ["Tối", "#17203a"],
};
function Variants({ item, shop, onClose }: { item: ShopItem; shop: Shop; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const cur = item.code === "AVATAR_FRAME" ? shop.equipped.avatarFrame : shop.equipped.appIcon;
  const [v, setV] = useState(cur ?? item.variants?.[0] ?? "");
  const me = useAuthStore((s) => s.user);
  const run = useMutation({
    mutationFn: async () => (item.owned ? engageApi.equip(item.code, v) : engageApi.buy(item.code, v)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["shop"] });
      void qc.invalidateQueries({ queryKey: qk.home });
      toast(item.owned ? "Đã đổi kiểu." : "Đã đổi đá quý và áp dụng.", "success");
      onClose();
    },
    onError: (e) => toast(errorMessage(e, "Chưa đổi được."), "error"),
  });
  return (
    <Modal open onClose={onClose} title={item.title} width={440}>
      <div className="flex items-center justify-center py-2">
        {item.code === "AVATAR_FRAME" ? (
          <span className="rounded-full p-1.5" style={{ background: SWATCH[v]?.[1] }}>
            <Av name={me?.displayName || me?.name} src={me?.avatarUrl} size={96} tone="violet" className="border-4 border-surface" />
          </span>
        ) : (
          <AppIcon variant={v} size={96} />
        )}
      </div>
      <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Chọn kiểu">
        {item.variants?.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={v === x} onClick={() => setV(x)} className={cn("flex flex-col items-center gap-1.5 p-2 rounded-[14px] border-2 text-[13px] font-semibold text-ink", v === x ? "border-brand" : "border-transparent hover:bg-ground")}>
            <span className="size-10 flex-none rounded-full border border-line" style={{ background: SWATCH[x]?.[1] ?? "#888" }} aria-hidden />
            {SWATCH[x]?.[0] ?? x}
          </button>
        ))}
      </div>
      {item.code === "APP_ICON" && <P>Biểu tượng áp dụng khi bạn thêm LingoArena vào màn hình chính. App đã thêm từ trước cần gỡ ra rồi thêm lại.</P>}
      <Btn block icon={item.owned ? undefined : Gem} loading={run.isPending} disabled={!item.owned && !item.canBuy} onClick={() => run.mutate()}>
        {item.owned ? "Dùng kiểu này" : item.canBuy ? `Đổi ${item.price} đá quý` : `Còn thiếu ${item.missingGems} đá quý`}
      </Btn>
    </Modal>
  );
}
export function AppIcon({ variant = "navy", size = 64 }: { variant?: string; size?: number }) {
  const bg = SWATCH[variant]?.[1] ?? SWATCH.navy[1];
  const line = variant === "light" || variant === "gold" ? "#2b417e" : "#fff";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="15" fill={bg} stroke="#0002" />
      <path d="M21 15v18a13 13 0 0 0 13 13h6" fill="none" stroke={line} strokeWidth="8" strokeLinecap="round" />
      <circle cx="46" cy="46" r="6.5" fill={variant === "gold" ? "#fff" : "#ffb71b"} />
    </svg>
  );
}

export function ShopPage() {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["shop"], queryFn: engageApi.shop });
  const [pick, setPick] = useState<ShopItem | null>(null);
  const [ask, setAsk] = useState<ShopItem | null>(null);
  const buy = useMutation({
    mutationFn: (code: ShopItem["code"]) => engageApi.buy(code),
    onSuccess: (s, code) => {
      if (s?.items) qc.setQueryData(["shop"], s);
      else void qc.invalidateQueries({ queryKey: ["shop"] });
      void qc.invalidateQueries({ queryKey: qk.home });
      void qc.invalidateQueries({ queryKey: ["streak"] });
      setAsk(null);
      toast(code === "XP_BOOST" ? "Đang nhân đôi XP trong 15 phút." : "Đã thêm một lượt đóng băng.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa đổi được."), "error"),
  });
  const s = q.data;
  const icon = s?.equipped.appIcon;
  const ready = !!s;
  useEffect(() => {
    if (ready) setAppIcon(icon);
  }, [ready, icon]);
  const boost = s?.boostUntil && +new Date(s.boostUntil) > Date.now();
  return (
    <GuestGate title="Đăng nhập để vào cửa hàng">
      <PageHead back="/learn" title="Cửa hàng" desc={s ? `Bạn có ${s.gems.toLocaleString("vi-VN")} đá quý.` : undefined} />
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5">
            {s!.items.map((i) => {
              const [Icon, tone] = ITEM[i.code];
              const full = i.max !== undefined && Number(i.owned) >= i.max;
              const on = i.code === "XP_BOOST" && boost;
              return (
                <Card key={i.code} className="flex flex-col gap-3.5">
                  <span className={cn("flex items-center justify-center size-16 flex-none rounded-[18px]", tone)}>
                    <Icon size={30} aria-hidden />
                  </span>
                  <H2>{i.title}</H2>
                  <P className="flex-1">
                    {on ? `Đang chạy, còn ${leftText(s!.boostUntil)}.` : `${i.description.replace(/\.$/, "")}.`}
                    {i.code === "STREAK_FREEZE" && i.max !== undefined && ` Đang có ${Number(i.owned)} trên ${i.max}.`}
                  </P>
                  {i.variants ? (
                    <Btn kind="sec" block icon={i.owned ? undefined : Gem} onClick={() => setPick(i)}>
                      {i.owned ? "Đổi kiểu" : i.price}
                    </Btn>
                  ) : (
                    <Btn kind="sec" block icon={full || on ? undefined : Gem} disabled={!i.canBuy || full || !!on} onClick={() => setAsk(i)}>
                      {full ? "Đã đủ lượt" : on ? "Đang dùng" : i.missingGems > 0 ? `${i.price}, còn thiếu ${i.missingGems}` : i.price}
                    </Btn>
                  )}
                </Card>
              );
            })}
          </div>
          <Card className="flex flex-col gap-1">
            <H2>Cách kiếm đá quý</H2>
            {s!.earn.map((e, i) => {
              const [Icon, tone, href] = ([[ListChecks, "ok", "/quests"], [Trophy, "amber", "/league"], [Flag, "brand", "/learn"]] as const)[/giải/i.test(e.title) ? 1 : /nhiệm vụ/i.test(e.title) ? 0 : 2];
              return <ListRow key={i} icon={Icon} tone={tone} title={e.title} desc={e.detail} href={href} />;
            })}
          </Card>
        </>
      )}
      {pick && s && <Variants item={pick} shop={s} onClose={() => setPick(null)} />}
      <Modal open={!!ask} onClose={() => setAsk(null)} title={`Đổi ${ask?.price} đá quý?`} width={400}>
        <P className="text-base">
          {ask?.title}. Sau khi đổi bạn còn {((s?.gems ?? 0) - (ask?.price ?? 0)).toLocaleString("vi-VN")} đá quý.
        </P>
        <div className="flex items-center gap-2.5">
          <Btn kind="sec" className="flex-1" onClick={() => setAsk(null)}>
            Thôi
          </Btn>
          <Btn className="flex-1" loading={buy.isPending} onClick={() => ask && buy.mutate(ask.code)}>
            Đổi
          </Btn>
        </div>
      </Modal>
    </GuestGate>
  );
}
