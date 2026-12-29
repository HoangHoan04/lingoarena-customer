"use client";

import { Buddy } from "@/components/cast/Buddy";
import { CountUp } from "@/components/cast/CountUp";
import { hostOf } from "@/components/cast/host";
import { MilestoneArt, ShareCardBtn } from "@/components/cast/MilestoneView";
import { milestoneAt } from "@/components/cast/milestones";
import { Track } from "@/components/cast/Scenery";
import { Bar, Btn, Chip, Hanzi, IconBtn, Loading, ErrorState, Mixed } from "@/components/kit";
import { WhySheet } from "./sheets";
import type { LocalSummary } from "./Player";
import { say } from "./parts";
import { useAppConfig, useHome } from "@/hooks/useLearn";
import { clock } from "@/hooks/useCountdown";
import { hasHan, type CourseTone } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { engageApi, sessionApi } from "@/services/v2";
import type { Quest, RecapRow, Session, SessionResult } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Award, Ban, Check, ChevronRight, CircleCheck, CircleX, CloudOff, Gem, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

function Shell({ children, foot, className }: { children: ReactNode; foot: ReactNode; className?: string }) {
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <main className={cn("flex flex-col gap-6 px-5 pt-14 pb-6 min-w-0 flex-1 w-full mx-auto max-w-[560px] lg:justify-center animate-rise", className)}>{children}</main>
      <footer className="sticky bottom-0 bg-surface p-5 flex flex-col gap-2 w-full mx-auto max-w-[560px]">{foot}</footer>
    </div>
  );
}

const Big = ({ children }: { children: ReactNode }) => <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] sm:text-[38px] font-extrabold leading-[1.08]">{children}</h1>;

export function StatBoxes({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {items.map(([a, b]) => (
        <div key={a} className="flex flex-col gap-1 p-3.5 sm:p-4 rounded-[18px] bg-ground">
          <span className="font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[26px] font-extrabold">{b}</span>
          <span className="text-[13px] text-ink-2">{a}</span>
        </div>
      ))}
    </div>
  );
}

const DOW = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export function WeekDots({ week }: { week: { date: string; studied: boolean; frozen: boolean }[] }) {
  return (
    <div className="flex items-center justify-between p-4.5 rounded-[20px] bg-ground">
      {week.map((d) => (
        <div key={d.date} className="flex flex-col items-center gap-2">
          <span className="text-[13px] text-ink-3 font-semibold">{DOW[new Date(`${d.date.slice(0, 10)}T12:00:00`).getDay()]}</span>
          <span
            className={cn("flex items-center justify-center size-8.5 flex-none rounded-full", d.studied ? "bg-gold text-ink-fixed" : d.frozen ? "bg-brand-soft text-brand" : "bg-line-2")}
            role="img"
            aria-label={d.studied ? "Đã học" : d.frozen ? "Đã dùng đóng băng" : "Chưa học"}
          >
            {(d.studied || d.frozen) && <Check size={18} strokeWidth={3} aria-hidden />}
          </span>
        </div>
      ))}
    </div>
  );
}

function QuestLine({ q, onClaim, claimed, busy }: { q: Quest; onClaim: () => void; claimed: boolean; busy: boolean }) {
  const done = q.progress >= q.target;
  const hot = q.justCompleted;
  return (
    <section className={cn("flex flex-col gap-3 p-4.5 rounded-[20px]", hot ? "bg-gold-soft" : "bg-ground")}>
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-base font-semibold">{q.title}</span>
        <span className={cn("text-sm font-semibold flex-none", hot ? "text-gold-deep" : "text-ink-2")}>
          {q.progress}/{q.target}
        </span>
      </div>
      <Bar value={(q.progress / Math.max(1, q.target)) * 100} tone={hot ? "gold" : done ? "ok" : "brand"} h={10} label={q.title} />
      {hot && (
        <div className="flex items-center justify-between gap-2.5">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold text-gold-deep">
            <Gem size={18} aria-hidden />+{q.rewardGems} đá quý
          </span>
          {q.status === "COMPLETED" && !claimed && (
            <Btn kind="gold" size={40} loading={busy} onClick={onClaim}>
              Nhận
            </Btn>
          )}
          {(claimed || q.status === "CLAIMED") && <span className="flex items-center gap-1 text-sm font-semibold text-ok">Đã nhận</span>}
        </div>
      )}
    </section>
  );
}

function RecapView({ session, onBack, unitId }: { session: Session; onBack: () => void; unitId?: string }) {
  const q = useQuery({ queryKey: ["recap", session.id], queryFn: () => sessionApi.recap(session.id) });
  const [why, setWhy] = useState<RecapRow | null>(null);
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="flex items-center gap-2 px-3 pt-3.5 w-full mx-auto max-w-[680px]">
        <IconBtn icon={ArrowLeft} label="Quay lại" onClick={onBack} />
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold">Xem lại bài</h1>
      </header>
      <main className="flex flex-col px-5 pt-2 min-w-0 flex-1 w-full mx-auto max-w-[680px]">
        {q.isPending && <Loading />}
        {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
        {q.data?.map((r) => {
          const text = r.lang === "vi" ? r.correctAnswer : r.question && hasHan(r.question) && !hasHan(r.correctAnswer) ? r.question : r.correctAnswer || r.question;
          const Icon = r.correct ? CircleCheck : CircleX;
          return (
            <div key={r.exerciseId} className="flex items-center gap-3 py-3.5 border-b border-line-2 items-start">
              <span className={cn("pt-0.5 flex-none", r.correct ? "text-ok" : "text-bad")}>
                <Icon size={20} aria-label={r.correct ? "Đúng" : "Sai"} />
              </span>
              <button type="button" disabled={r.correct} onClick={() => setWhy(r)} className="flex flex-col gap-1 min-w-0 flex-1 min-w-0 p-0 bg-transparent text-left text-ink enabled:hover:underline decoration-line">
                <span className="text-base font-semibold leading-[1.45]">
                  <Mixed>{text}</Mixed>
                </span>
                <span className="text-sm text-ink-2 leading-[1.5]">
                  {r.correct ? (
                    r.score != null ? `Điểm ${Math.round(r.score)}/100` : <Mixed>{r.translation || r.question}</Mixed>
                  ) : (
                    <>
                      Bạn trả lời: <Mixed>{r.yourAnswer?.replace(/[.。]+$/, "") || "bỏ qua"}</Mixed>. Bấm để xem vì sao.
                    </>
                  )}
                </span>
              </button>
              {(r.ttsText || r.audioUrl || r.lang !== "vi") && (
                <IconBtn icon={Volume2} label={`Nghe: ${text}`} onClick={() => say({ text, ttsText: r.ttsText, audioUrl: r.audioUrl, lang: r.lang })} />
              )}
            </div>
          );
        })}
      </main>
      <footer className="sticky bottom-0 bg-surface p-5 w-full mx-auto max-w-[680px]">
        <Btn block size={56} onClick={onBack}>
          Xong
        </Btn>
      </footer>
      {why && (
        <WhySheet
          open
          onClose={() => setWhy(null)}
          onNext={() => setWhy(null)}
          exerciseId={why.exerciseId}
          sessionId={session.id}
          answer={why.yourAnswer ? { text: why.yourAnswer } : null}
          unitId={unitId}
        />
      )}
    </div>
  );
}

type Step = "done" | "streak" | "quest" | "ad";

/** Chuỗi màn hình sau bài: kết quả, chuỗi ngày, nhiệm vụ, quảng cáo (chỉ gói Miễn phí). */
export function Finish({
  session,
  local,
  first,
  pending,
  tone,
  unitId,
  onExit,
  onRetry,
}: {
  session: Session;
  local: LocalSummary;
  first: SessionResult | null;
  pending?: Promise<SessionResult>;
  tone: CourseTone;
  unitId?: string;
  onExit: () => void;
  onRetry?: () => void;
}) {
  const qc = useQueryClient();
  const { data: config } = useAppConfig();
  const { data: home } = useHome();
  const [late, setLate] = useState<SessionResult | null>(null);
  const [failed, setFailed] = useState(!first && !pending);
  const [step, setStep] = useState<Step>("done");
  const [recap, setRecap] = useState(false);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const r = first ?? late;

  useEffect(() => {
    let on = true;
    pending?.then(
      (x) => on && setLate(x),
      () => on && setFailed(true),
    );
    return () => {
      on = false;
    };
  }, [pending]);
  useEffect(() => {
    if (r) {
      void qc.invalidateQueries({ queryKey: ["learn"] });
      void qc.invalidateQueries({ queryKey: ["review"] });
      void qc.invalidateQueries({ queryKey: ["quests"] });
      void qc.invalidateQueries({ queryKey: ["league"] });
      void qc.invalidateQueries({ queryKey: ["streak"] });
    }
  }, [r, qc]);

  const steps = useMemo<Step[]>(() => {
    const l: Step[] = ["done"];
    if (r?.streak.increased) l.push("streak");
    if (r?.quests.some((q) => q.justCompleted) || r?.badges.length) l.push("quest");
    if (config?.flags.ads && home?.plan === "FREE" && r) l.push("ad");
    return l;
  }, [r, config?.flags.ads, home?.plan]);
  const next = () => {
    const n = steps[steps.indexOf(step) + 1];
    if (n) setStep(n);
    else onExit();
  };

  if (recap) return <RecapView session={session} onBack={() => setRecap(false)} unitId={unitId} />;
  const kind = tone === "plum" ? "plum" : "pri";

  const mark = r && milestoneAt(r.streak.current);
  if (step === "streak" && mark)
    return (
      <Shell
        className="pt-6"
        foot={
          <>
            <Btn block size={56} kind={kind} onClick={next}>
              Tiếp tục
            </Btn>
            <ShareCardBtn m={mark} />
          </>
        }
      >
        <MilestoneArt m={mark} />
        <div className="flex flex-col gap-2 text-center">
          <Big>{mark.title}</Big>
          <p className="text-[17px] leading-[1.55] text-ink-2">{mark.text}</p>
        </div>
      </Shell>
    );
  if (step === "streak" && r)
    return (
      <Shell foot={<Btn block size={56} kind={kind} onClick={next}>Tiếp tục</Btn>}>
        <Buddy who="nghe" mood={r.streak.current === 1 ? "chao" : "mung"} size={150} />
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[64px] font-extrabold leading-[1]">
          <CountUp to={r.streak.current} suffix=" ngày" />
        </h1>
        <p className="text-lg leading-[1.5] font-medium">
          {r.streak.current === 1 ? "Ngày đầu tiên của chuỗi. Mai học tiếp nhé." : `Bạn đã học ${r.streak.current} ngày liên tục.`}
        </p>
        {r.streak.week.length > 0 && <WeekDots week={r.streak.week} />}
        <p className="text-[15px] leading-[1.6] text-ink-2">
          {r.streak.freezes
            ? `Bạn đang có ${r.streak.freezes} lượt đóng băng, tự dùng khi lỡ một ngày.`
            : "Chưa có lượt đóng băng nào. Đổi bằng đá quý trong Cửa hàng để giữ chuỗi khi lỡ một ngày."}
        </p>
      </Shell>
    );

  if (step === "quest" && r) {
    const won = r.quests.filter((q) => q.justCompleted);
    const claim = async (id: string) => {
      setBusy(id);
      try {
        await engageApi.claimQuest(id);
        setClaimed((c) => [...c, id]);
      } catch {
        /* để dành nhận ở trang Nhiệm vụ */
      } finally {
        setBusy(null);
      }
    };
    return (
      <Shell
        foot={
          <Btn
            block
            size={56}
            kind={kind}
            loading={!!busy}
            onClick={async () => {
              for (const q of won) if (q.status === "COMPLETED" && !claimed.includes(q.id)) await claim(q.id);
              next();
            }}
          >
            {won.length ? "Nhận và tiếp tục" : "Tiếp tục"}
          </Btn>
        }
      >
        <Big>{won.length ? `Xong ${won.length} nhiệm vụ` : "Huy hiệu mới"}</Big>
        {[...won, ...r.quests.filter((q) => !q.justCompleted)].map((q) => (
          <QuestLine key={q.id} q={q} busy={busy === q.id} claimed={claimed.includes(q.id)} onClaim={() => void claim(q.id)} />
        ))}
        {r.badges.map((b) => (
          <section key={b.id} className="flex items-center gap-3.5 p-4.5 rounded-[20px] bg-violet-soft">
            <span className="flex items-center justify-center size-13 flex-none rounded-full bg-violet text-on-brand flex-none animate-pop">
              <Award size={26} aria-hidden />
            </span>
            <div className="flex flex-col gap-0.75">
              <span className="text-base font-bold">{b.title}</span>
              {b.description && <span className="text-sm text-ink-2 leading-[1.5]">{b.description}</span>}
            </div>
          </section>
        ))}
      </Shell>
    );
  }

  if (step === "ad")
    return (
      <div className="flex flex-col min-h-dvh bg-surface text-ink">
        <header className="flex items-center justify-between px-4 pt-3.5 w-full mx-auto max-w-[560px]">
          <span className="text-[13px] text-ink-3 px-1">Quảng cáo</span>
          <IconBtn icon={X} label="Đóng quảng cáo" onClick={onExit} />
        </header>
        <main className="flex flex-col gap-5 px-5 pt-3 min-w-0 flex-1 w-full mx-auto max-w-[560px]">
          <div id="ad-after-lesson" className="min-w-0 flex-1 min-h-70 rounded-[24px] bg-ground flex items-center justify-center text-ink-3 text-[15px] text-center">
            Khung quảng cáo
          </div>
          <a href="/plans" className="flex items-center gap-3 p-4 rounded-[18px] bg-gold-soft text-gold-deep no-underline">
            <Ban size={20} aria-hidden />
            <span className="text-[15px] font-semibold min-w-0 flex-1">Plus bỏ hết quảng cáo</span>
            <ChevronRight size={20} aria-hidden />
          </a>
        </main>
        <footer className="p-5 w-full mx-auto max-w-[560px]">
          <Btn block size={56} kind={kind} onClick={onExit}>
            Về đường học
          </Btn>
        </footer>
      </div>
    );

  const accuracy = r ? Math.round(r.accuracy) : Math.round((local.correct / Math.max(1, local.total)) * 100);
  const ms = r?.durationMs || local.durationMs;
  const test = session.type === "UNIT_TEST" || session.type === "JUMP";
  const passed = r?.passed ?? (session.passPercent != null ? accuracy >= session.passPercent : undefined);
  const bad = test && passed === false;
  const title = bad
    ? "Chưa qua, gần được rồi"
    : r?.unitCompleted || (test && passed)
      ? session.type === "JUMP"
        ? "Đã mở đơn vị mới"
        : "Xong cả đơn vị"
      : session.type === "REVIEW" || session.type === "ITEMS"
        ? "Ôn xong rồi"
        : "Qua một ga nữa";
  const sub = bad
    ? `Cần đạt ${session.passPercent}% để qua. Những chỗ sai đã vào lịch ôn, ôn vài phút rồi thi lại nhé.`
    : r?.remainingLessonsInUnit
      ? `Bài “${session.title}” đã xong. Còn ${r.remainingLessonsInUnit} bài là hết đơn vị.`
      : `“${session.title}” đã xong.`;
  return (
    <Shell
      foot={
        <>
          {bad ? (
            <>
              <Btn block size={56} kind={kind} href="/review/practice">
                Ôn 5 phút rồi thi lại
              </Btn>
              {onRetry && (
                <Btn block kind="sec" onClick={onRetry}>
                  Thi lại luôn
                </Btn>
              )}
              <Btn block kind="txt" onClick={onExit}>
                Về đường học
              </Btn>
            </>
          ) : (
            <Btn block size={56} kind={kind} onClick={next}>
              Tiếp tục
            </Btn>
          )}
          {r && (
            <Btn block kind="txt" onClick={() => setRecap(true)}>
              Xem lại các câu
            </Btn>
          )}
        </>
      }
    >
      {/* Tàu vào ga; chưa đạt thì dừng trước ga một đoạn */}
      <Track scene={session.exercises.length + session.title.length} at={bad ? 12 : 48} stops={3} lit={bad ? 1 : 2} height={196} body={tone === "plum" ? "#8C2F5E" : undefined} className="rounded-[24px] flex-none">
        <Buddy who={test ? "khoa" : hostOf(undefined, tone, false)} mood={bad ? "covu" : "mung"} size={118} className="absolute right-4 bottom-3.5" />
      </Track>
      <Big>{title}</Big>
      <p className="text-[17px] leading-[1.55] text-ink-2">
        <Mixed>{sub}</Mixed>
      </p>
      {!r && (
        <p role="status" className="flex items-center gap-2.5 p-3.5 rounded-[14px] bg-gold-soft text-gold-deep text-sm font-semibold leading-[1.45]">
          <CloudOff size={18} className="flex-none" aria-hidden />
          {failed ? "Kết quả tạm tính trên máy. Có mạng lại sẽ tự gửi và cộng XP." : "Đang đồng bộ với máy chủ, đây là kết quả tạm."}
        </p>
      )}
      <StatBoxes
        items={[
          ["XP", r ? <CountUp key="xp" to={r.xp + r.bonusXp} prefix="+" /> : "…"],
          ["Đúng", <CountUp key="ok" to={accuracy} suffix="%" />],
          // Mở lại một phiên đã làm xong từ trước thì không có thời gian để kể
          ...(ms >= 5000 ? [["Thời gian", clock(ms / 1000)] as [string, string]] : []),
        ]}
      />
      {!!r?.gems.earned && (
        <div>
          <Chip tone="violet" icon={Gem}>
            +{r.gems.earned} đá quý
          </Chip>
        </div>
      )}
      {!!r?.newItems.length && (
        <section className="flex flex-col gap-2.5 p-4.5 rounded-[18px] border border-line">
          <h2 className="text-base font-semibold">{r.newItems.length} mục vừa học đã vào lịch ôn</h2>
          <div className="flex items-center flex-wrap gap-2 text-base leading-[1.6] text-ink-2">
            {r.newItems.map((n, i) =>
              hasHan(n.text) ? (
                <Hanzi key={n.itemId} text={n.text} pinyin={n.reading} size={24} className="text-ink px-1" />
              ) : (
                <span key={n.itemId}>
                  {n.text}
                  {i < r.newItems.length - 1 ? "," : ""}
                </span>
              ),
            )}
          </div>
        </section>
      )}
    </Shell>
  );
}
