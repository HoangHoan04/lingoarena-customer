"use client";

import { Btn, ErrorState, Mixed, RouteLine, SkeletonList } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { qk, useHome } from "@/hooks/useLearn";
import { isZh, langName, toneOf } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { learnApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { NoCourse } from "./NoCourse";
import { JumpModal, type UnitPos } from "./Path";

export function SectionsView() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const q = useQuery({ queryKey: qk.path(), queryFn: () => learnApi.path(), enabled: authed });
  const { data: home } = useHome();
  const noCourse = !!home && !home.course;
  const [jump, setJump] = useState<UnitPos | null>(null);
  const course = q.data?.course;
  const tone = toneOf(course);
  const zh = isZh(course?.toLang);
  const btn = zh ? "plum" : "pri";
  return (
    <>
      <PageHead back="/learn" title={course ? `Tuyến ${langName(course.toLang).toLowerCase().replace("anh", "Anh").replace("trung", "Trung")}` : "Tất cả các phần"} />
      {noCourse && <NoCourse />}
      {q.isPending && <SkeletonList rows={4} />}
      {q.isError && !noCourse && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.data && (
        <div className="flex flex-col gap-4">
          {q.data.sections.map((s) => {
            const active = s.status === "ACTIVE";
            const done = s.status === "COMPLETED";
            const first = s.units[0];
            const pinyin = zh && /pinyin|nhập môn/i.test(`${s.title} ${s.levelCode}`);
            return (
              <section key={s.id} className={cn("flex items-center flex-wrap gap-4 sm:gap-6 p-5 sm:p-6 rounded-[24px] bg-surface", active ? "border-2 border-ink" : "border border-line-2")}>
                <span className={cn("font-heading tracking-[-0.01em] text-balance font-extrabold leading-[1.1] min-w-25 sm:w-32.5", s.levelCode.length > 3 ? "text-[26px]" : "text-[38px]")}>{s.levelCode}</span>
                <div className="flex flex-col gap-2 min-w-0 flex-[1_1_280px] min-w-0">
                  <span className="text-base font-semibold leading-[1.45]">
                    <Mixed>{s.description || s.title}</Mixed>
                  </span>
                  <span className="text-sm text-ink-3">
                    {s.unitCount} đơn vị
                    {done ? ", đã xong hết" : active ? `, bạn đã xong ${s.completedUnits}` : ""}
                  </span>
                  {(active || done) && (
                    <RouteLine total={s.unitCount} current={s.completedUnits} tone={tone} dot={10} thickness={4} />
                  )}
                  {(active || done) && (
                    <details className="pt-1">
                      <summary className="cursor-pointer text-sm font-semibold text-brand w-fit">Xem các đơn vị</summary>
                      <ol className="flex flex-col m-0 p-0 pt-2 list-none">
                        {s.units.map((u, i) => (
                          <li key={u.id} className="flex items-center justify-between gap-2.5 py-1.5 border-b border-line-2 text-sm">
                            <span>
                              {i + 1}. <Mixed>{u.title}</Mixed>
                            </span>
                            {u.status === "LOCKED" ? (
                              <span className="text-ink-3">Chưa mở</span>
                            ) : (
                              <Btn kind="txt" size={40} href={`/learn?unit=${u.id}`}>
                                {u.status === "COMPLETED" ? "Ôn lại" : "Vào học"}
                              </Btn>
                            )}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
                {pinyin ? (
                  <Btn kind="sec" href="/learn/pinyin">
                    Bảng pinyin
                  </Btn>
                ) : active ? (
                  <Btn kind={btn} href="/learn">
                    Học tiếp
                  </Btn>
                ) : done ? (
                  <Btn kind="sec" href={`/learn?unit=${first?.id}`}>
                    Ôn lại
                  </Btn>
                ) : (
                  first && (
                    <Btn kind="sec" onClick={() => setJump({ section: s, unit: first, index: 0 })}>
                      Thi vượt
                    </Btn>
                  )
                )}
              </section>
            );
          })}
          <section className="flex items-center flex-wrap gap-4 sm:gap-6 p-5 sm:p-6 rounded-[24px] bg-surface border border-line-2">
            <span className="font-heading tracking-[-0.01em] text-balance text-[22px] font-extrabold leading-[1.1] w-32.5">Sang luyện thi</span>
            <div className="flex flex-col gap-2 min-w-0 flex-[1_1_280px]">
              <span className="text-base font-semibold leading-[1.45]">
                {zh ? "Đề HSK theo cấu trúc mới" : "Đề IELTS, TOEIC, VSTEP và Aptis"}
              </span>
              <span className="text-sm text-ink-3">Vào lúc nào cũng được, không cần học hết tuyến</span>
            </div>
            <Btn kind="sec" href={zh ? "/practice/hsk" : "/exams"}>
              Xem luyện thi
            </Btn>
          </section>
          {zh && (
            <p className="text-sm leading-[1.6] text-ink-3">
              Mốc so sánh gần đúng, dùng nội bộ: HSK 1–2 khoảng A1, HSK 3 khoảng A2. Không có bảng quy đổi chính thức.
            </p>
          )}
        </div>
      )}
      <JumpModal pos={jump} onClose={() => setJump(null)} tone={tone} />
    </>
  );
}
