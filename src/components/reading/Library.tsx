"use client";

import { Btn, Chip, Empty, ErrorState, Field, Pills, Skeleton, TONE, type Tone } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { questionService } from "@/services/question.service";
import type { QuestionGroup } from "@/types/question";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Bike, BookOpenText, Gauge, HandHeart, HousePlug, Mail, PackageX, Search, Trees, type LucideIcon } from "lucide-react";
import { useState } from "react";

const TAKE = 24;
const LOOK: [LucideIcon, Tone][] = [
  [HousePlug, "ok"],
  [Mail, "brand"],
  [Trees, "amber"],
  [Bike, "violet"],
  [HandHeart, "plum"],
  [PackageX, "bad"],
];
const lookOf = (id: string) => LOOK[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % LOOK.length];
export const wordCount = (g: QuestionGroup) => g.wordCount || (g.passageText || (g.segments ?? []).map((s) => s.text).join(" ")).split(/\s+/).filter(Boolean).length;

export const useExamTypes = () => useQuery({ queryKey: ["exam-types"], queryFn: questionService.lookupExamTypes, staleTime: 36e5 });
export const EXAMS = ["TOEIC", "IELTS", "VSTEP", "APTIS"];
export const examLabel = (c: string) => (c === "APTIS" ? "Aptis" : c);

export function ReadingLibrary() {
  const [kw, setKw] = useState("");
  const [exam, setExam] = useState("ALL");
  const [page, setPage] = useState(0);
  const keyword = useDebounced(kw.trim());
  const types = useExamTypes();
  const examTypeId = types.data?.find((t) => t.code?.toUpperCase() === exam)?.id;
  const q = useQuery({
    queryKey: ["reading", keyword, examTypeId, page],
    queryFn: () => questionService.paginationGroups(page * TAKE, TAKE, { stimulusType: "passage", keyword: keyword || undefined, examTypeId }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHead
        back="/practice"
        title="Đọc"
        desc="Bài đọc theo dạng đề thi, có tra từ ngay trong bài."
        actions={
          <>
            <Btn kind="sec" icon={Gauge} href="/reading/speed">
              Đọc tốc độ
            </Btn>
            <Btn kind="sec" icon={BookOpenText} href="/reading/graded">
              Truyện phân cấp
            </Btn>
          </>
        }
      />
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm bài đọc" value={kw} onChange={(e) => { setKw(e.target.value); setPage(0); }} wrapClassName="lg:flex-1" />
        <Pills
          label="Kỳ thi"
          value={exam}
          onChange={(v) => {
            setExam(v);
            setPage(0);
          }}
          items={[{ value: "ALL", label: "Tất cả" }, ...EXAMS.map((v) => ({ value: v, label: examLabel(v) }))]}
        />
      </div>
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-52 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty
          icon={BookOpenText}
          tone="amber"
          title={keyword || exam !== "ALL" ? "Không có bài đọc nào khớp" : "Chưa có bài đọc nào"}
          action={
            (keyword || exam !== "ALL") && (
              <Btn kind="sec" onClick={() => { setKw(""); setExam("ALL"); }}>
                Xóa bộ lọc
              </Btn>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4.5">
            {q.data.data.map((g) => {
              const [Icon, tone] = lookOf(g.id);
              const n = g.questionsCount ?? g.questions?.length ?? 0;
              return (
                <Link key={g.id} href={`/reading/${g.id}`} className="flex flex-col gap-3 p-4 pb-5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
                  <span className={cn("flex items-center justify-center h-26 rounded-[16px]", TONE[tone])}>
                    <Icon size={44} strokeWidth={1.4} aria-hidden />
                  </span>
                  <span className="flex items-center justify-between gap-2 items-start">
                    <span className="text-[17px] font-bold leading-[1.4]">{g.title}</span>
                    {(g.examType?.name || g.cefrLevel) && <Chip tone="mute">{g.examType?.name || g.cefrLevel}</Chip>}
                  </span>
                  <span className="text-sm text-ink-2">
                    {[wordCount(g) > 0 && `${wordCount(g)} từ`, n > 0 && `${n} câu`, g.recommendedTimeMin && `${g.recommendedTimeMin} phút`].filter(Boolean).join(", ")}
                  </span>
                </Link>
              );
            })}
          </div>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="bài" />
        </>
      )}
    </>
  );
}
