"use client";

import { Bar, Btn, Card, ErrorState, GuestGate, H2, Notice, P, Segmented, Skeleton, SkeletonList, Tabs, type BarTone, useMounted } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { useMyCourses } from "@/hooks/useLearn";
import { Link } from "@/i18n/routing";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { pronApi } from "@/services/v2";
import type { IpaSound, Lang } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Mouth } from "./Mouth";

const tone = (v: number): BarTone => (v < 50 ? "bad" : v < 70 ? "gold" : "ok");

export function PronOverview() {
  const router = useRouter();
  const param = useSearchParams().get("lang");
  const mounted = useMounted();
  const active = useMyCourses().data?.find((c) => c.isActive)?.course.toLang;
  const zh = mounted && active === "zh-Hans";
  const lang: Lang = param === "zh" || (!param && zh) ? "zh-Hans" : "en";
  const run = (sound?: string) => `/practice/pronunciation/run?${new URLSearchParams({ ...(lang === "zh-Hans" && { lang: "zh" }), ...(sound && { sound }) })}`;
  const q = useQuery({ queryKey: ["pron", lang], queryFn: () => pronApi.overview(lang) });
  const left = q.data?.dailyLimit != null ? Math.max(0, q.data.dailyLimit - q.data.todayCount) : null;
  return (
    <>
      <PageHead back="/practice" title="Phát âm" desc="Tập trung vào những âm người Việt hay nhầm." />
      <div className="max-w-105">
        <Segmented
          label="Ngôn ngữ"
          value={lang}
          onChange={(v) => router.replace(v === "zh-Hans" ? "?lang=zh" : "?lang=en")}
          items={[
            { value: "en", label: "Tiếng Anh" },
            { value: "zh-Hans", label: "Tiếng Trung" },
          ]}
        />
      </div>
      <TwoCol
        side={
          <>
            <Card className="flex flex-col gap-3">
              <H2>Bài nói mỗi ngày</H2>
              <P className="text-base">
                5 câu, khoảng 3 phút.
                {left != null && ` Hôm nay còn ${left} lượt chấm.`}
              </P>
              <Btn kind={lang === "zh-Hans" ? "plum" : "pri"} href={run()}>
                Bắt đầu
              </Btn>
            </Card>
            {lang === "en" ? (
              <Card className="flex flex-col gap-3">
                <H2>Bảng phiên âm</H2>
                <P>44 âm tiếng Anh, có cách đặt lưỡi và môi.</P>
                <Btn kind="sec" href="/practice/pronunciation/ipa">
                  Mở bảng IPA
                </Btn>
              </Card>
            ) : (
              <Card className="flex flex-col gap-3">
                <H2>Thanh điệu tiếng Trung</H2>
                <P>Thanh mẫu, vận mẫu và bốn thanh.</P>
                <Btn kind="sec" href="/learn/pinyin">
                  Mở bảng pinyin
                </Btn>
              </Card>
            )}
          </>
        }
      >
        <GuestGate title="Đăng nhập để xem âm cần luyện">
          <Card>
            <H2>Âm bạn cần luyện</H2>
            {q.isPending ? (
              <SkeletonList rows={4} />
            ) : q.isError ? (
              <ErrorState error={q.error} onRetry={() => q.refetch()} />
            ) : (
              <>
                {q.data.assessment === "none" && <Notice tone="amber">Dịch vụ chấm phát âm chưa bật. Bạn vẫn nghe mẫu và nghe lại giọng mình được.</Notice>}
                {q.data.assessment === "transcript" && <Notice>Điểm hiện dựa trên chữ máy nghe được, chưa chấm riêng từng âm.</Notice>}
                {q.data.sounds.map((s) => (
                  <Link key={s.sound} href={run(s.sound)} className="flex items-center flex-wrap gap-4 py-4 border-b border-line-2 last:border-0 no-underline text-ink">
                    <span className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold w-20">{s.sound}</span>
                    <span className="flex flex-col gap-0.75 min-w-0 flex-1 min-w-40">
                      <span className="text-base font-semibold">{s.examples.join(", ")}</span>
                      {s.commonMistake && <span className="text-sm text-ink-2">{s.commonMistake}</span>}
                    </span>
                    {s.score != null ? (
                      <>
                        <span className="w-25 sm:w-35">
                          <Bar value={s.score} tone={tone(s.score)} label={`Điểm ${Math.round(s.score)}`} />
                        </span>
                        <b className="text-[15px] tabular-nums w-7 text-right">{Math.round(s.score)}</b>
                      </>
                    ) : (
                      <span className="text-sm text-ink-3">Chưa luyện</span>
                    )}
                  </Link>
                ))}
              </>
            )}
          </Card>
        </GuestGate>
      </TwoCol>
    </>
  );
}

export function IpaTable() {
  const q = useQuery({ queryKey: ["ipa"], queryFn: pronApi.ipa, staleTime: Infinity });
  const [tab, setTab] = useState<IpaSound["type"]>("consonant");
  const [pick, setPick] = useState<string>("θ");
  const list = q.data?.filter((s) => s.type === tab) ?? [];
  const n = (t: IpaSound["type"]) => q.data?.filter((s) => s.type === t).length ?? "";
  const cur = list.find((s) => s.symbol === pick) ?? list[0];
  return (
    <>
      <PageHead back="/practice/pronunciation" title="Bảng phiên âm" desc="Chạm một âm để nghe và xem cách đặt lưỡi." />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "vowel", label: `Nguyên âm ${n("vowel")}` },
          { value: "consonant", label: `Phụ âm ${n("consonant")}` },
        ]}
      />
      {q.isPending ? (
        <Skeleton className="h-80 rounded-[20px]" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100px,100%),1fr))] gap-2.5">
            {list.map((s) => (
              <button
                key={s.symbol}
                type="button"
                aria-pressed={s === cur}
                onClick={() => {
                  setPick(s.symbol);
                  speak(s.example, "en");
                }}
                className={cn("flex flex-col items-center gap-1 py-4 rounded-[16px]", s === cur ? "bg-brand text-on-brand border border-brand" : "bg-surface border border-line-2 text-ink hover:border-line")}
              >
                <span className="text-[26px] font-bold">{s.symbol}</span>
                <span className={cn("text-sm", s !== cur && "text-ink-2")}>{s.example}</span>
              </button>
            ))}
          </div>
          {cur && (
            <Card>
              <div className="flex items-center flex-wrap gap-6">
                <Mouth symbol={cur.symbol} vowel={cur.type === "vowel"} />
                <div className="flex flex-col gap-2.5 min-w-0 flex-1 min-w-60">
                  <H2>
                    /{cur.symbol}/ như trong “{cur.example}”
                  </H2>
                  <P className="text-base">{cur.tip}</P>
                  <div className="flex items-center flex-wrap gap-2.5">
                    <Btn kind="sec" onClick={() => speak(cur.example, "en")}>
                      Nghe lại
                    </Btn>
                    <Btn href={`/practice/pronunciation/run?sound=${encodeURIComponent(`/${cur.symbol}/`)}`}>Luyện âm này</Btn>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </>
  );
}
