"use client";

import { Btn, Card, Chip, Empty, ErrorState, Area, Field, Pills, Select, Skeleton } from "@/components/kit";
import { EXAMS, examLabel, useExamTypes } from "@/components/reading/Library";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link, useRouter } from "@/i18n/routing";
import { mapQuestionToWritingTopic } from "@/lib/skill-mappers";
import { countWords, customPrompt, SCALES } from "@/lib/writingDraft";
import { questionService } from "@/services/question.service";
import { writingApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FilePenLine, Repeat2, Search } from "lucide-react";
import { useState } from "react";

const TAKE = 24;
export function WritingLibrary() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const [kw, setKw] = useState("");
  const [exam, setExam] = useState("ALL");
  const [page, setPage] = useState(0);
  const keyword = useDebounced(kw.trim());
  const examTypeId = useExamTypes().data?.find((t) => t.code?.toUpperCase() === exam)?.id;
  const q = useQuery({
    queryKey: ["writing", keyword, examTypeId, page],
    queryFn: () => questionService.pagination(page * TAKE, TAKE, { questionType: "ESSAY", keyword: keyword || undefined, examTypeId }),
    placeholderData: keepPreviousData,
  });
  const past = useQuery({ queryKey: ["writing-submissions"], queryFn: () => writingApi.list(0, 5), enabled: authed });
  const filtered = !!keyword || exam !== "ALL";
  return (
    <>
      <PageHead
        back="/practice"
        title="Viết"
        desc="Viết theo đề thi, nhận điểm từng tiêu chí."
        actions={
          <>
            <Btn kind="sec" icon={FilePenLine} href="/writing/new">
              Tự nhập đề
            </Btn>
            <Btn kind="sec" icon={Repeat2} href="/writing/rewrite">
              Viết lại câu
            </Btn>
          </>
        }
      />
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm đề viết" value={kw} onChange={(e) => { setKw(e.target.value); setPage(0); }} wrapClassName="lg:flex-1" />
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
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-42 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty icon={FilePenLine} title={filtered ? "Không có đề nào khớp" : "Chưa có đề viết nào"} action={<Btn href="/writing/new">Tự nhập đề</Btn>}>
          Bạn vẫn viết và được chấm với đề của riêng mình.
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4.5">
            {q.data.data.map((x) => {
              const t = mapQuestionToWritingTopic(x);
              return (
                <Link key={x.id} href={`/writing/${x.id}`} className="flex flex-col justify-between gap-4.5 min-h-42.5 p-5.5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
                  <span className="flex items-center flex-wrap gap-2">
                    {x.examType && <Chip tone="brand">{[x.examType.name, x.examSection?.name].filter(Boolean).join(" ")}</Chip>}
                    {x.topics?.[0] && <Chip tone="mute">{x.topics[0].name}</Chip>}
                  </span>
                  <span className="text-lg font-bold leading-[1.4] line-clamp-3">{t.prompt}</span>
                  <span className="text-sm text-ink-2">
                    {t.minWords} từ, {t.timeLimitMin} phút
                  </span>
                </Link>
              );
            })}
          </div>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="đề" />
        </>
      )}
      {!!past.data?.data.length && (
        <Card className="flex flex-col gap-1">
          <h2 className="font-heading tracking-[-0.01em] text-balance text-xl font-bold">Bài đã nộp</h2>
          {past.data.data.map((s) => (
            <Link key={s.id} href={`/writing/submissions/${s.id}`} className="flex items-center justify-between gap-3 py-3.5 border-b border-line-2 last:border-0 no-underline text-ink">
              <span className="flex flex-col gap-0.5 min-w-0">
                <span className="text-base font-semibold truncate">{s.promptTitle}</span>
                <span className="text-sm text-ink-2">
                  {new Date(s.createdAt).toLocaleDateString("vi-VN")}, {s.wordCount} từ
                </span>
              </span>
              {s.status === "GRADED" && s.result ? <b className="font-heading tracking-[-0.01em] text-balance text-xl tabular-nums">{s.result.overall.toLocaleString("vi-VN")}</b> : <Chip tone={s.status === "FAILED" ? "bad" : "amber"}>{s.status === "FAILED" ? "Chưa chấm được" : "Đang chấm"}</Chip>}
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}

export function CustomPromptForm() {
  const router = useRouter();
  const [v, setV] = useState({ title: "", prompt: "", minWords: "150", timeLimitMin: "30", scale: "IELTS_TASK2" });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <>
      <PageHead back="/writing" title="Tự nhập đề" desc="Dán đề từ lớp học, tài liệu hoặc công việc của bạn." />
      <form
        className="max-w-190"
        onSubmit={(e) => {
          e.preventDefault();
          if (countWords(v.prompt) < 3) return setErr("Dán đề bài vào đây trước khi bắt đầu.");
          customPrompt.set({
            title: v.title.trim() || v.prompt.trim().slice(0, 70),
            prompt: v.prompt.trim(),
            minWords: Math.min(2000, Math.max(10, Number(v.minWords) || 150)),
            timeLimitMin: Math.min(240, Math.max(1, Number(v.timeLimitMin) || 30)),
            scale: v.scale,
          });
          router.push("/writing/custom");
        }}
      >
        <Card className="flex flex-col gap-5">
          <Field label="Tiêu đề" placeholder="Ví dụ: Email xin nghỉ phép" value={v.title} onChange={set("title")} maxLength={120} />
          <Area label="Nội dung đề" required rows={6} placeholder="Dán toàn bộ yêu cầu bằng tiếng Anh" value={v.prompt} onChange={(e) => { setErr(""); set("prompt")(e); }} error={err || undefined} />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
            <Field label="Số từ tối thiểu" type="number" inputMode="numeric" min={10} max={2000} value={v.minWords} onChange={set("minWords")} />
            <Field label="Thời gian (phút)" type="number" inputMode="numeric" min={1} max={240} value={v.timeLimitMin} onChange={set("timeLimitMin")} />
            <Select label="Chấm theo" value={v.scale} onChange={set("scale")} options={SCALES} />
          </div>
          <div>
            <Btn type="submit">Bắt đầu viết</Btn>
          </div>
        </Card>
      </form>
    </>
  );
}
