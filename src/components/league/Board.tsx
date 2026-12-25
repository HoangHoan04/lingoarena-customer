"use client";

import { Av, Btn, Card, Empty, ErrorState, Pills, Select, SkeletonList } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { EXAM_LIST } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { leaderboardService } from "@/services/leaderboard.service";
import { useAuthStore } from "@/stores/useAuthStore";
import type { LeaderboardRow } from "@/types/learning";
import type { Person } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { LeagueTabs, RankRow } from "./parts";

const who = (r: LeaderboardRow): Person => r.person ?? { userId: r.userId, name: r.metadataJson?.username || "Người học ẩn tên" };

export function BoardPage() {
  const myId = useAuthStore((s) => s.user?.id);
  const [kind, setKind] = useState<"XP" | "ELO" | "EXAM">("XP");
  const [period, setPeriod] = useState("ALL_TIME");
  const [exam, setExam] = useState("TOEIC");
  const q = useQuery({
    queryKey: ["board", kind, period, exam],
    queryFn: () => leaderboardService.snapshots(kind === "XP" ? "STUDY_POINTS" : "ARENA_ELO", kind === "XP" ? period : "ALL_TIME", kind === "EXAM" ? exam : undefined),
  });
  const rows = q.data ?? [];
  const unit = kind === "XP" ? " XP" : " Elo";
  const val = (r: LeaderboardRow) => `${Number(r.score).toLocaleString("vi-VN")}${unit}`;
  const mine = (r: LeaderboardRow) => r.isMe ?? r.userId === myId;
  const pod = rows.length >= 3 ? [rows[1], rows[0], rows[2]] : [];
  return (
    <>
      <PageHead title="Bảng xếp hạng" />
      <LeagueTabs />
      <div className="flex items-center flex-wrap justify-between gap-3">
        <Pills
          label="Loại bảng"
          value={kind}
          onChange={setKind}
          items={[
            { value: "XP", label: "Điểm kinh nghiệm" },
            { value: "ELO", label: "Elo đấu trường" },
            { value: "EXAM", label: "Theo kỳ thi" },
          ]}
        />
        {kind === "XP" ? (
          <Select
            label="Khoảng thời gian"
            hideLabel
            wrapClassName="w-48"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={[
              { value: "ALL_TIME", label: "Từ trước tới nay" },
              { value: "MONTHLY", label: "Tháng này" },
              { value: "WEEKLY", label: "Tuần này" },
            ]}
          />
        ) : kind === "EXAM" ? (
          <Select label="Kỳ thi" hideLabel wrapClassName="w-48" value={exam} onChange={(e) => setExam(e.target.value)} options={EXAM_LIST.map((e) => ({ value: e.code, label: e.name }))} />
        ) : null}
      </div>
      {q.isPending ? (
        <SkeletonList rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !rows.length ? (
        <Empty icon={Trophy} title="Bảng này chưa có ai" action={<Btn href={kind === "XP" ? "/learn" : "/arena"}>{kind === "XP" ? "Học một bài" : "Vào đấu trường"}</Btn>} />
      ) : (
        <>
          {pod.length > 0 && (
            <ol className="grid grid-cols-3 gap-2.5 sm:gap-3.5 items-end">
              {pod.map((r, i) => (
                <li key={r.id} className="flex flex-col items-center gap-3 min-w-0">
                  <Av name={who(r).name} src={who(r).avatarUrl} size={64} />
                  <b className="text-base text-center truncate max-w-full">
                    {who(r).name}
                    {mine(r) && " (bạn)"}
                  </b>
                  <div className={cn("flex flex-col items-center justify-center gap-1 w-full rounded-[20px]", ["h150 bg-brandT", "h-47.5 bg-gold-soft", "h-31.5 bg-amber-soft"][i])}>
                    <span className="font-heading tracking-[-0.01em] text-balance text-[40px] font-extrabold">{r.rank}</span>
                    <span className="text-sm sm:text-[15px] tabular-nums">{val(r)}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {rows.length > pod.length && (
            <Card className="p-2 sm:p-3">
              <ol className="flex flex-col gap-0.5">
                {rows.slice(pod.length).map((r) => (
                  <RankRow key={r.id} rank={r.rank} person={who(r)} me={mine(r)} value={val(r)} />
                ))}
              </ol>
            </Card>
          )}
          <p className="text-sm text-ink-2">Chỉ hiện người đã đồng ý xuất hiện công khai.</p>
        </>
      )}
    </>
  );
}
