"use client";

import { Btn, Card, Empty, ErrorState, H2, KV, ListRow, Mixed, P, Skeleton, SkeletonList } from "@/components/kit";
import { qk } from "@/hooks/useLearn";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { reviewApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ItemKind, ReviewSummary } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { Boxes, Check, ChevronRight, CircleHelp, Languages, Mic, NotebookPen, Repeat, SpellCheck, type LucideIcon } from "lucide-react";

export const KIND: Record<ItemKind, { label: string; unit: string; icon: LucideIcon }> = {
  word: { label: "Từ vựng", unit: "từ", icon: Repeat },
  grammar: { label: "Ngữ pháp", unit: "điểm ngữ pháp", icon: SpellCheck },
  sound: { label: "Phát âm", unit: "mẫu phát âm", icon: Mic },
  char: { label: "Chữ Hán", unit: "chữ Hán", icon: Languages },
  sentence: { label: "Mẫu câu", unit: "mẫu câu", icon: Repeat },
};

export const useReviewSummary = () => {
  const authed = useAuthStore((s) => s.isAuthenticated);
  return useQuery({ queryKey: qk.review, queryFn: reviewApi.summary, enabled: authed });
};

const DOW = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export function Forecast({ days }: { days: ReviewSummary["forecast"] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <ul className="flex items-center items-end gap-2 sm:gap-3 h-37.5 p-0 m-0 list-none" aria-label="Số thẻ đến hạn mỗi ngày">
      {days.map((d, i) => (
        <li key={d.date} className="flex flex-col items-center justify-end gap-2 min-w-0 flex-1 h-full">
          <span className="text-[13px] font-semibold tabular-nums">{d.count}</span>
          <span className={cn("w-full rounded-[8px]", i === 0 ? "bg-violet" : "bg-violet-soft")} style={{ height: Math.max(6, (d.count / max) * 96) }} />
          <span className="text-[13px] text-ink-3">{i === 0 ? "Nay" : DOW[new Date(`${d.date.slice(0, 10)}T12:00:00`).getDay()]}</span>
        </li>
      ))}
    </ul>
  );
}

const outline =
  "flex items-center justify-center h-12.5 px-4.5 rounded-[14px] text-base font-semibold no-underline text-on-brand border-2 border-current hover:bg-white/10";

function Hero({ data: s }: { data: ReviewSummary }) {
  const parts = (Object.keys(KIND) as ItemKind[]).filter((k) => s.byKind[k] > 0).map((k) => `${s.byKind[k]} ${KIND[k].unit}`);
  return (
    <section className="flex flex-col gap-3 p-5.5 sm:p-8 rounded-[28px] bg-violet text-on-brand">
      <span className="text-[15px] font-semibold">Đến hạn hôm nay</span>
      <h1 className="font-heading tracking-[-0.01em] text-balance text-3xl sm:text-[42px] font-extrabold leading-[1.1]">
        {s.due} thẻ, khoảng {s.minutes} phút
      </h1>
      <p className="text-base leading-[1.6]">{parts.length ? `${parts.join(", ")}. ` : ""}Ôn lúc này là vừa kịp trước khi quên.</p>
      <div className="flex items-center flex-wrap gap-2.5 pt-2">
        <Link href="/review/session" className="flex items-center justify-center h-12.5 px-5.5 rounded-[14px] text-base font-semibold no-underline bg-white text-ink-fixed hover:brightness-95">
          Ôn ngay
        </Link>
        {s.due > 5 && (
          <Link href="/review/quick" className={outline}>
            Chỉ 5 thẻ
          </Link>
        )}
      </div>
    </section>
  );
}

export function ReviewHome() {
  const q = useReviewSummary();
  if (q.isPending)
    return (
      <>
        <Skeleton className="h-52 rounded-[28px]" />
        <SkeletonList rows={3} />
      </>
    );
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa tải được lịch ôn" />;
  const s = q.data;
  const next = s.nextDueAt ? new Date(s.nextDueAt) : null;
  const fresh = s.memory.total === 0;
  return (
    <>
      {s.due > 0 ? (
        <Hero data={s} />
      ) : (
        <Empty
          icon={Check}
          tone="ok"
          title={fresh ? "Chưa có thẻ nào" : "Chưa có gì cần ôn"}
          className="py-10"
          action={
            <>
              <Btn href="/learn">{fresh ? "Học bài đầu tiên" : "Học bài tiếp theo"}</Btn>
              {!fresh && s.dueTomorrow > 0 && (
                <Btn kind="txt" href="/review/session?ahead=1">
                  Ôn trước thẻ ngày mai
                </Btn>
              )}
            </>
          }
        >
          {fresh
            ? "Từ và điểm ngữ pháp bạn học sẽ tự vào đây, tới lúc sắp quên thì nhắc ôn."
            : `${s.dueTomorrow ? `${s.dueTomorrow} thẻ đến hạn ngày mai. ` : next ? `Thẻ tiếp theo đến hạn ngày ${next.toLocaleDateString("vi-VN")}. ` : ""}Học bài mới để có thêm thẻ.`}
        </Empty>
      )}
      {!fresh && (
        <div className="grid items-start gap-5 lg:gap-6 lg:grid-cols-[minmax(0,20fr)_minmax(280px,11fr)]">
          <div className="flex flex-col gap-5 lg:gap-6 min-w-0">
            {s.attention.length > 0 && (
              <Card className="flex flex-col gap-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <H2>Cần chú ý</H2>
                  <Btn kind="txt" size={44} href="/review/items?state=weak">
                    Xem cả kho
                  </Btn>
                </div>
                {s.attention.map((a) => {
                  const m = KIND[a.item.kind] ?? KIND.word;
                  return (
                    <ListRow
                      key={a.item.id}
                      icon={m.icon}
                      tone={a.reason === "WRONG" ? "bad" : "amber"}
                      title={
                        <>
                          <Mixed>{a.item.text}</Mixed>
                          {a.item.kind !== "grammar" && <span className="font-normal text-ink-2">: {a.item.meaningVi}</span>}
                        </>
                      }
                      desc={a.reason === "WRONG" ? `Sai ${a.wrongCount} lần trong 7 ngày` : `Quên sau ${a.days} ngày`}
                      right={
                        <Btn
                          kind="sec"
                          size={44}
                          href={a.item.kind === "sound" ? `/practice/pronunciation/run?sound=${encodeURIComponent(a.item.text)}` : `/review/practice?items=${a.item.id}`}
                        >
                          {a.item.kind === "sound" ? "Luyện nói" : "Luyện"}
                        </Btn>
                      }
                    />
                  );
                })}
              </Card>
            )}
            <Card className="flex flex-col gap-3.5">
              <H2>7 ngày tới</H2>
              <P>Số thẻ đến hạn mỗi ngày. Học bài mới sẽ thêm thẻ vào lịch.</P>
              <Forecast days={s.forecast} />
            </Card>
          </div>
          <div className="flex flex-col gap-5 lg:gap-6 min-w-0">
            <Card className="flex flex-col gap-2">
              <H2>Trí nhớ của bạn</H2>
              <KV
                rows={[
                  ["Tổng số mục", s.memory.total],
                  ["Nhớ chắc (trên 21 ngày)", s.memory.strong],
                  ["Đang củng cố", s.memory.learning],
                  ["Mới học", s.memory.fresh],
                  ["Tỷ lệ nhớ 30 ngày", s.memory.retention30d == null ? "Chưa đủ dữ liệu" : `${Math.round(s.memory.retention30d)}%`],
                ]}
              />
            </Card>
            <Card className="py-2 sm:py-2">
              <ListRow icon={Boxes} tone="violet" title="Kho kiến thức" desc={`${s.memory.total} mục`} href="/review/items" right={<ChevronRight size={20} aria-hidden />} />
              <ListRow icon={NotebookPen} title="Sổ tay từ vựng" desc={`${s.notebookCount} từ bạn tự lưu`} href="/vocabulary/notebook" right={<ChevronRight size={20} aria-hidden />} />
              <ListRow icon={CircleHelp} tone="ok" title="Lịch ôn hoạt động ra sao" desc="Giải thích ngắn" href="/vocabulary/srs" right={<ChevronRight size={20} aria-hidden />} />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
