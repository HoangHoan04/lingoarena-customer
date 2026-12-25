"use client";

import { Btn, Card, Chip, Empty, ErrorState, GuestGate, H2, Pills, RouteLine, Skeleton, SkeletonList, TONE, Table, type Tone } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { EXAM_LIST, HSK_LEVELS, examOf, partsOf, type Exam, type ExamPart } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { assessmentService } from "@/services/assessment.service";
import { examApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { AssessmentSummary } from "@/types/assessment";
import type { AttemptRow } from "@/types/v2";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookOpenText, ChevronRight, ClipboardList, Headphones, History, ListChecks, Mic, PenLine, Route, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { minutesText, useExamType, vn } from "./data";

export const SOLID: Partial<Record<Tone, string>> = { brand: "bg-brand", ok: "bg-ok", amber: "bg-amber", violet: "bg-violet", plum: "bg-plum" };
const SKILL_ICON: Record<ExamPart["skill"], LucideIcon> = { LISTENING: Headphones, READING: BookOpenText, SPEAKING: Mic, WRITING: PenLine, GRAMMAR: ListChecks };

export function ExamList() {
  return (
    <>
      <PageHead
        back="/practice"
        title="Luyện thi"
        desc="Chọn kỳ thi bạn cần."
        actions={
          <Btn kind="sec" icon={History} href="/practice/history">
            Lịch sử làm bài
          </Btn>
        }
      />
      <div className="flex flex-col gap-3.5">
        {EXAM_LIST.map((e) => (
          <Link key={e.slug} href={`/practice/${e.slug}`} className="flex items-center flex-wrap gap-5 p-5 sm:p-6 rounded-[22px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
            <span className={cn("flex items-center justify-center size-15 flex-none rounded-[18px] text-on-brand", SOLID[e.tone])}>
              <e.icon size={28} aria-hidden />
            </span>
            <span className="flex flex-col gap-1 basis-52 grow-3 min-w-0">
              <span className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold">{e.name}</span>
              <span className="text-[15px] text-ink-2 leading-[1.5]">{e.who}</span>
            </span>
            <span className="basis-52 grow-2">
              <RouteLine total={e.parts.length} current={e.parts.length} tone={e.tone} />
              <span className="flex items-center justify-between pt-2 text-[13px] text-ink-2">
                <span>{e.parts[0].name}</span>
                <span>{e.parts.at(-1)!.name}</span>
              </span>
            </span>
            <ChevronRight size={20} aria-hidden className="text-ink-3 hidden sm:block" />
          </Link>
        ))}
      </div>
    </>
  );
}

const running = (a: AttemptRow) => a.status.toUpperCase() === "IN_PROGRESS" && (!a.expiresAt || new Date(a.expiresAt).getTime() > Date.now());

function PaperCard({ a, e, tries }: { a: AssessmentSummary; e: Exam; tries: AttemptRow[] }) {
  const open = tries.find(running);
  const done = tries.find((t) => ["SUBMITTED", "GRADED"].includes(t.status.toUpperCase()));
  const left = open?.expiresAt ? Math.max(1, Math.round((new Date(open.expiresAt).getTime() - Date.now()) / 60000)) : null;
  const ready = `/practice/${e.slug}/exam?paper=${a.slug}`;
  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between items-start gap-2.5">
        <H2>{a.title}</H2>
        <Chip tone={a.isFree ? "ok" : "gold"}>{a.isFree ? "Miễn phí" : "Plus"}</Chip>
      </div>
      <p className="text-[15px] text-ink-2 leading-[1.5] min-w-0 flex-1">
        {open ? `Đang làm dở${left ? `, còn ${left} phút` : ""}` : done ? (done.convertedScore ? `Đã làm: ${vn(done.convertedScore)} điểm` : "Đã làm") : `Chưa làm${a.durationSeconds ? `, ${minutesText(a.durationSeconds)}` : ""}`}
      </p>
      <div className="flex items-center flex-wrap gap-2.5 pt-2">
        {open ? (
          <Btn size={44} href={`/practice/attempts/${open.id}/run`}>
            Làm tiếp
          </Btn>
        ) : done ? (
          <>
            <Btn size={44} href={`/practice/attempts/${done.id}`}>
              Xem kết quả
            </Btn>
            <Btn size={44} kind="sec" href={ready}>
              Làm lại
            </Btn>
          </>
        ) : (
          <Btn size={44} href={ready}>
            Thi thử đủ đề
          </Btn>
        )}
      </div>
    </Card>
  );
}

export function ExamHub({ slug }: { slug: string }) {
  const e = examOf(slug)!;
  const authed = useAuthStore((s) => s.isAuthenticated);
  const [show, setShow] = useState("ALL");
  const { type, types, isPending: wait } = useExamType(e);
  const parts = partsOf(e, type);
  const papers = useQuery({ queryKey: ["papers", e.slug, types.length], queryFn: async () => (await Promise.all(types.map((t) => assessmentService.list({ examTypeId: t.id }, 0, 60)))).flatMap((r) => r.data), enabled: !!type });
  const tries = useQuery({ queryKey: ["attempts", e.code, 0], queryFn: () => examApi.attempts(0, 100, e.code === "HSK" ? {} : { examCode: e.code }), enabled: authed });
  const of = (a: AssessmentSummary) => (tries.data?.data ?? []).filter((t) => t.assessmentId === a.id);
  const list = (papers.data ?? []).filter((a) => (show === "TODO" ? !of(a).length : show === "FREE" ? a.isFree : true));
  return (
    <>
      <PageHead
        back="/exams"
        title={e.name}
        desc={`${(types.length === 1 && type?.description) || e.who}. ${e.score}.`}
        actions={
          <Btn kind="sec" icon={Route} href="/path">
            Lộ trình tới mục tiêu
          </Btn>
        }
      />
      <section className="flex flex-col gap-5.5 p-5 sm:p-7.5 rounded-[24px] bg-surface border border-line-2">
        <h2 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold">Một đề có {parts.length} phần</h2>
        <ol className="grid gap-y-5 grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
          {parts.map((p, i) => (
            <li key={p.name} className="flex items-center sm:flex-col sm:items-stretch gap-3.5 sm:gap-3">
              <span className="flex items-center" aria-hidden>
                <span className={cn("size-4.5 flex-none rounded-full flex-none", SOLID[e.tone])} />
                <span className={cn("hidden sm:block h-1.5 min-w-0 flex-1", i < parts.length - 1 && SOLID[e.tone])} />
              </span>
              <span className="flex flex-col gap-0.75 pr-3">
                <span className="text-[17px] font-bold leading-[1.35]">{p.name}</span>
                <span className="text-sm text-ink-2 leading-[1.5]">
                  {p.count}
                  <br className="hidden sm:block" />
                  <span className="sm:hidden">{p.time && ", "}</span>
                  {p.time}
                </span>
              </span>
            </li>
          ))}
        </ol>
        {e.code === "HSK" && (
          <Table minWidth={620} caption="Đề HSK mới theo từng cấp" columns={[{ label: "Cấp" }, { label: "Nghe" }, { label: "Đọc" }, { label: "Viết" }, { label: "Điểm đạt" }]} rows={HSK_LEVELS} />
        )}
      </section>
      <div className="flex items-center flex-wrap justify-between gap-3">
        <H2>Đề thi thử</H2>
        <Pills
          label="Lọc đề"
          value={show}
          onChange={setShow}
          items={[
            { value: "ALL", label: "Tất cả" },
            { value: "TODO", label: "Chưa làm" },
            { value: "FREE", label: "Miễn phí" },
          ]}
        />
      </div>
      {wait || (type && papers.isPending) ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-[20px]" />
          ))}
        </div>
      ) : papers.isError ? (
        <ErrorState error={papers.error} onRetry={() => papers.refetch()} />
      ) : !list.length ? (
        <Empty icon={ClipboardList} title={show === "ALL" ? `Chưa có đề ${e.name} nào` : "Không có đề nào khớp"}>
          {show === "ALL" ? "Bạn vẫn luyện từng phần được ở bên dưới." : undefined}
        </Empty>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4.5">
          {list.map((a) => (
            <PaperCard key={a.id} a={a} e={e} tries={of(a)} />
          ))}
        </div>
      )}
      <H2>Luyện từng phần</H2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3.5">
        {parts.map((p) => {
          const Icon = SKILL_ICON[p.skill];
          return (
            <Link key={p.name} href={`/practice/${e.slug}/drill?skill=${p.skill}`} className="flex items-center gap-3.5 p-4.5 rounded-[18px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
              <span className={cn("flex items-center justify-center size-11 flex-none rounded-[12px]", TONE[e.tone])}>
                <Icon size={21} aria-hidden />
              </span>
              <span className="flex flex-col gap-0.75 min-w-0 flex-1">
                <span className="text-base font-semibold">{p.name}</span>
                <span className="text-sm text-ink-2">Không tính giờ</span>
              </span>
              <ChevronRight size={20} aria-hidden className="text-ink-3" />
            </Link>
          );
        })}
      </div>
    </>
  );
}

const TAKE = 20;
export function ExamHistory() {
  const [code, setCode] = useState("ALL");
  const [page, setPage] = useState(0);
  const q = useQuery({ queryKey: ["attempts", code, "p", page], queryFn: () => examApi.attempts(page * TAKE, TAKE, code === "ALL" ? {} : { examCode: code }), placeholderData: keepPreviousData, retry: 1 });
  const row = (a: AttemptRow) => {
    const s = a.status.toUpperCase();
    const live = running(a);
    const wait = s === "SUBMITTED" && (a.gradingStatus ?? "").toUpperCase() !== "COMPLETED";
    return [
      a.title,
      new Date(a.submittedAt || a.startedAt).toLocaleDateString("vi-VN"),
      a.convertedScore ? vn(a.convertedScore) : wait || live ? "Chưa có" : "Xem trong bài",
      live ? <Chip tone="mute">Làm dở</Chip> : wait || s === "GRADING" ? <Chip tone="gold">Đang chấm</Chip> : s === "GRADED" || s === "SUBMITTED" ? <Chip tone="ok">Đã chấm</Chip> : <Chip tone="mute">Hết giờ</Chip>,
      <Btn key="b" kind="txt" size={44} href={live ? `/practice/attempts/${a.id}/run` : `/practice/attempts/${a.id}`}>
        {live ? "Làm tiếp" : "Xem"}
      </Btn>,
    ];
  };
  return (
    <GuestGate title="Đăng nhập để xem lịch sử làm bài">
      <PageHead back="/exams" title="Lịch sử làm bài" />
      <Pills
        label="Kỳ thi"
        value={code}
        onChange={(v) => {
          setCode(v);
          setPage(0);
        }}
        items={[{ value: "ALL", label: "Tất cả" }, ...EXAM_LIST.flatMap((e) => (e.code === "HSK" ? ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6"].map((c) => ({ value: c, label: `HSK ${c[3]}` })) : [{ value: e.code, label: e.name.split(" ")[0] }]))]}
      />
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty icon={History} title="Bạn chưa làm đề nào" action={<Btn href="/exams">Chọn một đề</Btn>} />
      ) : (
        <>
          <Card className="p-3">
            <Table minWidth={680} caption="Lịch sử làm bài" columns={[{ label: "Đề" }, { label: "Ngày" }, { label: "Kết quả" }, { label: "Trạng thái" }, { label: "" }]} rows={q.data.data.map(row)} />
          </Card>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="lượt" />
        </>
      )}
    </GuestGate>
  );
}
