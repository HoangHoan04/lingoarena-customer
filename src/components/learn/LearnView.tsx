"use client";

import { Bar, Btn, Empty, ErrorState, Notice, Skeleton } from "@/components/kit";
import { qk, useHome } from "@/hooks/useLearn";
import { isZh, toneOf } from "@/lib/lang";
import { learnApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useQuery } from "@tanstack/react-query";
import { Flag, Map as MapIcon, Route } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  currentIndex,
  flatUnits,
  GoalDone,
  JumpModal,
  LearnSide,
  LessonRoute,
  NextUnit,
  PinyinSwitch,
  UnitHead,
  type UnitPos,
} from "./Path";

function PathSkeleton() {
  return (
    <div role="status" aria-label="Đang tải đường học" className="flex flex-col gap-5">
      <Skeleton className="h-36 rounded-[24px]" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-5 sm:pl-2">
          <Skeleton className="size-11 flex-none rounded-full" />
          <Skeleton className="h-12 flex-1" />
        </div>
      ))}
    </div>
  );
}

export function LearnView() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const { data: home } = useHome();
  const q = useQuery({ queryKey: qk.path(), queryFn: () => learnApi.path(), enabled: authed, retry: false });
  const wanted = useSearchParams().get("unit");
  const [pick, setPick] = useState<number | null>(null);
  const [jump, setJump] = useState<UnitPos | null>(null);

  // Chưa chọn khóa nào: đưa sang bước chọn ngôn ngữ
  const noCourse = (home && !home.course) || (q.error as { response?: { status?: number } } | null)?.response?.status === 404;
  if (noCourse) {
    return (
      <Empty
        icon={Route}
        title="Chọn một tuyến để bắt đầu"
        action={<Btn href="/start/language">Chọn khóa học</Btn>}
      >
        Bạn chưa vào khóa nào. Chọn tiếng Anh hoặc tiếng Trung, mất khoảng một phút.
      </Empty>
    );
  }
  if (q.isPending) return <PathSkeleton />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa tải được đường học" />;

  const path = q.data;
  const units = flatUnits(path);
  const tone = toneOf(path.course);
  const zh = isZh(path.course.toLang);
  if (!units.length)
    return (
      <Empty icon={Route} title="Khóa này đang được biên soạn">
        Nội dung sẽ hiện ở đây khi được duyệt xong.
      </Empty>
    );
  const cur = currentIndex(units);
  const fromUrl = wanted ? units.findIndex((u) => u.unit.id === wanted) : -1;
  const i = pick ?? (fromUrl >= 0 ? fromUrl : cur);
  const pos = units[i];
  const upcoming = units.slice(i + 1).filter((u) => u.unit.status === "LOCKED").slice(0, 2);
  const currentLesson = units[cur].unit.lessons.find((l) => l.status === "CURRENT");

  return (
    <>
      {path.isCompleted && (
        <Notice tone="ok" icon={Flag} title="Bạn đã đi hết tuyến này" action={<Btn size={44} kind="ok" href="/exams">Sang luyện thi</Btn>}>
          Ôn lại lúc nào cũng được, hoặc chuyển sang luyện đề của một kỳ thi.
        </Notice>
      )}
      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,3fr)_minmax(280px,1fr)]">
        <div className="flex flex-col gap-5 lg:gap-6 min-w-0">
          {home?.dailyGoal.met && i === cur && (
            <GoalDone home={home} zh={zh} nextHref={currentLesson ? `/learn/lesson/${currentLesson.id}` : undefined} />
          )}
          <UnitHead pos={pos} tone={tone} prev={i > 0} next={i < units.length - 1} onMove={(d) => setPick(i + d)} />
          {home && !home.dailyGoal.met && (
            <div className="flex items-center gap-3 px-1 xl:hidden">
              <span className="text-sm font-semibold whitespace-nowrap">
                {home.dailyGoal.xp}/{home.dailyGoal.target} XP
              </span>
              <Bar value={(home.dailyGoal.xp / Math.max(1, home.dailyGoal.target)) * 100} tone="gold" h={10} label="Mục tiêu hôm nay" />
            </div>
          )}
          {zh && <PinyinSwitch />}
          <LessonRoute lessons={pos.unit.lessons} unitId={pos.unit.id} tone={tone} resume={path.resumeSession} />
          {upcoming.map((u) => (
            <NextUnit key={u.unit.id} pos={u} onJump={setJump} />
          ))}
          <div className="flex items-center flex-wrap justify-center gap-2.5">
            {i !== cur && (
              <Btn kind={zh ? "plum" : "pri"} onClick={() => setPick(cur)}>
                Về bài đang học
              </Btn>
            )}
            <Btn kind="sec" icon={MapIcon} href="/learn/sections">
              Xem tất cả các phần
            </Btn>
          </div>
        </div>
        {home && (
          <aside aria-label="Hôm nay" className="flex flex-col gap-4 min-w-0">
            <LearnSide home={home} />
          </aside>
        )}
      </div>
      <JumpModal pos={jump} onClose={() => setJump(null)} tone={tone} />
    </>
  );
}
