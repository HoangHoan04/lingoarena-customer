"use client";

import { Btn, Card, Empty, ErrorState, Field, GuestGate, H2, IconBtn, ListRow, Notice, P, Pills, RouteLine, Segmented, SkeletonList, Table, Tabs, errorMessage } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead, TwoCol } from "@/components/shell";
import { EXAM_LIST, examOf } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { learningService } from "@/services/learning.service";
import { questionService } from "@/services/question.service";
import { examApi, learnApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { LearningGoal, LearningPathItem, UserErrorItem } from "@/types/learning";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Repeat, Route } from "lucide-react";
import { useState } from "react";
import { useExamType, vn } from "./data";

const DAY = 864e5;
const orNull = async <T,>(p: Promise<T>) => {
  try {
    return await p;
  } catch (e) {
    if ((e as { response?: { status?: number } }).response?.status === 404) return null;
    throw e;
  }
};
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** Đường dẫn máy chủ trả còn theo bản 1.0, đổi sang trang mới. */
export function pathHref(it: LearningPathItem) {
  const h = it.reasonJson?.href ?? "";
  if (it.itemType === "MOCK_EXAM" || h.startsWith("/questions")) return "/exams";
  if (h.startsWith("/courses/lesson/")) return "/courses";
  if (/^\/grammar\/[0-9a-f-]{36}$/.test(h)) return "/grammar";
  return h || "/practice";
}
const KIND: Record<string, string> = { FLASHCARD_REVIEW: "Ôn từ vựng", MOCK_EXAM: "Thi thử", LESSON: "Bài học", PRACTICE_SET: "Luyện tập" };

function GoalForm({ goal, onDone }: { goal?: LearningGoal | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState((examOf(goal?.examType?.code) ?? EXAM_LIST[0]).code);
  const e = EXAM_LIST.find((x) => x.code === code)!;
  const { types, isPending } = useExamType(e);
  const [typeId, setTypeId] = useState<string | undefined>(goal?.examTypeId);
  const [target, setTarget] = useState(String(goal ? Number(goal.targetScore) : e.goal.preset));
  const [now, setNow] = useState(goal?.currentScore ? String(Number(goal.currentScore)) : "");
  const [date, setDate] = useState(goal?.examDate?.slice(0, 10) ?? "");
  const [mins, setMins] = useState(String(goal?.minutesPerDay ?? 30));
  const [tried, setTried] = useState(false);
  const type = types.find((t) => t.id === typeId) ?? types[0];
  const n = Number(target.replace(",", "."));
  const cur = now ? Number(now.replace(",", ".")) : undefined;
  const bad = !target || Number.isNaN(n) || n < e.goal.min || n > e.goal.max || (n * 10) % (e.goal.step * 10) !== 0 ? `Nhập điểm ${e.goal.hint.charAt(0).toLowerCase()}${e.goal.hint.slice(1)}` : undefined;
  const curBad = cur !== undefined && (Number.isNaN(cur) || cur < 0 || cur > e.goal.max) ? "Điểm chưa đúng" : undefined;
  const dateBad = date && date <= today() ? "Chọn một ngày sau hôm nay" : undefined;
  const weeks = date ? Math.round((+new Date(date) - Date.now()) / DAY / 7) : 0;
  const make = useMutation({
    mutationFn: async () => {
      await learningService.createGoal({ examTypeId: type!.id, targetScore: n, currentScore: cur, examDate: date || undefined, minutesPerDay: Number(mins) });
      return learningService.generatePath();
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["goal"] }), qc.invalidateQueries({ queryKey: ["path"] })]);
      onDone();
    },
  });
  return (
    <Card className="flex flex-col gap-6 max-w-190">
      <div className="flex flex-col gap-2.5">
        <span className="text-[15px] font-semibold">Bạn thi gì?</span>
        <Pills
          label="Kỳ thi"
          value={code}
          onChange={(v) => {
            setCode(v);
            setTypeId(undefined);
            setTarget(String(EXAM_LIST.find((x) => x.code === v)!.goal.preset));
          }}
          items={EXAM_LIST.map((x) => ({ value: x.code, label: x.name.split(" ")[0] }))}
        />
        {types.length > 1 && <Segmented label="Cấp" value={type?.id ?? ""} onChange={setTypeId} items={types.map((t) => ({ value: t.id, label: t.name }))} />}
        {!isPending && !type && <span className="text-sm text-bad">Kỳ thi này chưa mở. Bạn chọn kỳ thi khác nhé.</span>}
      </div>
      <div className="flex items-center flex-wrap items-start gap-4">
        <div className="basis-50 min-w-0 flex-1">
          <Field label="Điểm mục tiêu" inputMode="decimal" value={target} onChange={(x) => setTarget(x.target.value)} hint={e.goal.hint} error={tried ? bad : undefined} />
        </div>
        <div className="basis-50 min-w-0 flex-1">
          <Field label="Điểm gần nhất" inputMode="decimal" value={now} onChange={(x) => setNow(x.target.value)} hint="Chưa thi thì bỏ trống" error={tried ? curBad : undefined} />
        </div>
        <div className="basis-50 min-w-0 flex-1">
          <Field label="Ngày thi dự kiến" type="date" value={date} min={today()} onChange={(x) => setDate(x.target.value)} hint="Chưa chốt thì bỏ trống" error={tried ? dateBad : undefined} />
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <span className="text-[15px] font-semibold">Mỗi ngày học bao lâu?</span>
        <Segmented label="Mỗi ngày học bao lâu?" value={mins} onChange={setMins} items={["15", "30", "45", "60"].map((v) => ({ value: v, label: `${v} phút` }))} />
      </div>
      {weeks > 0 && !bad && (
        <Notice>
          {cur !== undefined && cur < n ? `Từ ${vn(cur)} lên ${vn(n)} trong ${weeks} tuần, ` : `Còn ${weeks} tuần tới ngày thi, `}
          {mins} phút mỗi ngày, 5 ngày mỗi tuần là khoảng {Math.round((weeks * 5 * Number(mins)) / 60)} giờ học.
        </Notice>
      )}
      {make.isError && <Notice tone="bad">{errorMessage(make.error, "Chưa tạo được lộ trình. Bạn thử lại nhé.")}</Notice>}
      <div className="flex items-center flex-wrap gap-2.5">
        <Btn
          loading={make.isPending}
          disabled={!type}
          onClick={() => {
            setTried(true);
            if (!bad && !curBad && !dateBad) make.mutate();
          }}
        >
          Tạo lộ trình
        </Btn>
        {goal && (
          <Btn kind="sec" onClick={onDone}>
            Giữ mục tiêu cũ
          </Btn>
        )}
      </div>
    </Card>
  );
}

function PathBody({ goal, onEdit }: { goal: LearningGoal; onEdit: () => void }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const path = useQuery({ queryKey: ["path"], queryFn: () => orNull(learningService.currentPath()) });
  const due = useQuery({ queryKey: ["learn-home"], queryFn: () => learnApi.home(), retry: 0 });
  const errs = useQuery({ queryKey: ["errors", false, 0, 3], queryFn: () => learningService.errors(0, 3, false) });
  const e = examOf(goal.examType?.code);
  const done = useMutation({
    mutationFn: learningService.completeItem,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["path"] });
      toast("Đã xong, cộng 10 điểm kinh nghiệm.", "success");
    },
    onError: (x) => toast(errorMessage(x, "Chưa lưu được."), "error"),
  });
  const again = useMutation({ mutationFn: learningService.generatePath, onSuccess: () => qc.invalidateQueries({ queryKey: ["path"] }), onError: (x) => toast(errorMessage(x), "error") });
  const start = +new Date(path.data?.generatedAt ?? Date.now());
  const end = goal.examDate ? +new Date(goal.examDate) : 0;
  const days = end ? Math.ceil((end - Date.now()) / DAY) : 0;
  const weeks = Math.min(16, Math.max(1, Math.ceil((end - start) / DAY / 7)));
  const week = Math.min(weeks, Math.floor((Date.now() - start) / DAY / 7) + 1);
  const isDone = (i: LearningPathItem) => i.status === "COMPLETED";
  const items = path.data?.items ?? [];
  const t = today();
  // Lỡ ngày thì dồn sang hôm nay, không báo đỏ
  const now = items.filter((i) => i.scheduledDate.slice(0, 10) <= t && (!isDone(i) || i.scheduledDate.slice(0, 10) === t));
  const later = items.filter((i) => i.scheduledDate.slice(0, 10) > t && !isDone(i));
  const cards = due.data?.due?.count ?? 0;
  const ok = now.filter(isDone).length;
  return (
    <>
      <PageHead
        back="/practice"
        title={`${goal.examType?.name ?? e?.name ?? "Mục tiêu"} ${vn(Number(goal.targetScore))}`}
        desc={end ? (days > 0 ? `Còn ${days} ngày, tuần ${week} trên ${weeks}.` : "Ngày thi đã qua. Đặt mục tiêu mới khi bạn sẵn sàng.") : `${goal.minutesPerDay} phút mỗi ngày, chưa chốt ngày thi.`}
        actions={
          <Btn kind="sec" icon={Pencil} onClick={onEdit}>
            Sửa mục tiêu
          </Btn>
        }
      />
      <section className="flex flex-col gap-4 p-5 sm:p-7 rounded-[24px] bg-surface border border-line-2">
        <div className="flex items-center justify-between gap-3 text-[15px] font-semibold">
          <span>{goal.currentScore ? `Lần gần nhất: ${vn(Number(goal.currentScore))}` : "Chưa có điểm lần trước"}</span>
          <span>Mục tiêu: {vn(Number(goal.targetScore))}</span>
        </div>
        <RouteLine total={end ? Math.max(2, weeks) : 4} current={end ? week : 1} tone={e?.tone} />
        <span className="text-[15px] text-ink-2 leading-[1.5]">{end ? "Mỗi ga là một tuần. Cứ bốn tuần nên làm một đề thi thử để xem mình đang ở đâu." : "Thêm ngày thi để xem lộ trình chia theo tuần."}</span>
      </section>
      <TwoCol
        side={
          <Card className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2.5">
              <H2>Sổ lỗi sai</H2>
              <Btn kind="txt" size={44} href="/path/errors">
                Tất cả
              </Btn>
            </div>
            {errs.data?.data.length ? errs.data.data.map((x) => <ListRow key={x.id} icon={Repeat} tone="bad" title={x.description || "Câu sai trong bài thi"} desc={`Sai ${x.occurrenceCount} lần`} href="/path/errors" />) : <P>{errs.isPending ? "Đang tải" : "Chưa có lỗi nào."}</P>}
          </Card>
        }
      >
        <Card className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2.5">
            <H2>Việc hôm nay</H2>
            {now.length > 0 && (
              <span className="text-[15px] text-ink-2">
                {ok} trên {now.length}
              </span>
            )}
          </div>
          {path.isPending ? (
            <SkeletonList rows={3} />
          ) : path.isError ? (
            <ErrorState error={path.error} onRetry={() => path.refetch()} />
          ) : (
            <>
              {cards > 0 && <ListRow icon={Repeat} tone="violet" title={`Ôn ${cards} thẻ đến hạn`} desc={`Khoảng ${due.data!.due.minutes} phút`} right={<Btn kind="sec" size={44} href="/review">Mở</Btn>} />}
              {now.map((i) => {
                const d = isDone(i);
                const name = i.reasonJson?.title ?? KIND[i.itemType] ?? "Việc cần làm";
                return (
                  <div key={i.id} className="flex items-center gap-3.5 py-3.5 border-b border-line-2 last:border-0">
                    <button type="button" role="checkbox" aria-checked={d} aria-label={`Xong: ${name}`} disabled={d || done.isPending} onClick={() => done.mutate(i.id)} className={cn("flex items-center justify-center size-11 flex-none p-0 rounded-full flex-none", d ? "bg-ok text-on-brand" : "bg-surface border-2 border-line")}>
                      {d && <Check aria-hidden />}
                    </button>
                    <div className="flex flex-col gap-0.75 min-w-0 flex-1 min-w-0">
                      <span className={cn("text-base font-semibold", d && "text-ink-3 line-through")}>{name}</span>
                      <span className="text-sm text-ink-2">{KIND[i.itemType] ?? "Luyện tập"}</span>
                    </div>
                    {!d && (
                      <Btn kind="sec" size={44} href={pathHref(i)}>
                        Mở
                      </Btn>
                    )}
                  </div>
                );
              })}
              {!now.length && !cards && (
                <div className="flex flex-col items-start gap-3.5 py-3.5">
                  <P className="text-base">{later.length ? "Hôm nay không có việc nào. Bạn làm trước việc của ngày mai cũng được." : "Bạn đã làm hết việc trong lộ trình này."}</P>
                  {!later.length && (
                    <Btn loading={again.isPending} onClick={() => again.mutate()}>
                      Xếp việc mới
                    </Btn>
                  )}
                </div>
              )}
            </>
          )}
        </Card>
        {later.length > 0 && (
          <Card className="flex flex-col gap-1">
            <H2>Sắp tới</H2>
            {later.slice(0, 7).map((i) => (
              <ListRow key={i.id} icon={Route} title={i.reasonJson?.title ?? KIND[i.itemType]} desc={`${KIND[i.itemType] ?? "Luyện tập"}, ${new Date(i.scheduledDate).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" })}`} href={pathHref(i)} />
            ))}
          </Card>
        )}
      </TwoCol>
    </>
  );
}

export function MyPath() {
  const goal = useQuery({ queryKey: ["goal"], queryFn: () => orNull(learningService.currentGoal()) });
  const [edit, setEdit] = useState(false);
  return (
    <GuestGate title="Đăng nhập để tạo lộ trình thi">
      {goal.isPending ? (
        <SkeletonList rows={4} />
      ) : goal.isError ? (
        <ErrorState error={goal.error} onRetry={() => goal.refetch()} />
      ) : goal.data && !edit ? (
        <PathBody goal={goal.data} onEdit={() => setEdit(true)} />
      ) : (
        <>
          <PageHead back="/practice" title="Lộ trình thi cá nhân" desc="Chọn mục tiêu, hệ thống xếp việc cho từng ngày." />
          <GoalForm goal={goal.data} onDone={() => setEdit(false)} />
        </>
      )}
    </GuestGate>
  );
}

const FROM: Record<string, string> = { attempt_answer: "Bài thi", session_item: "Bài học", answer_evaluation: "Bài viết" };
const TAKE = 20;
export function ErrorBook() {
  const [tab, setTab] = useState("OPEN");
  const [page, setPage] = useState(0);
  const sum = useQuery({ queryKey: ["error-summary"], queryFn: () => examApi.errorSummary() });
  const q = useQuery({ queryKey: ["errors", tab, page], queryFn: () => learningService.errors(page * TAKE, TAKE, tab === "DONE"), placeholderData: keepPreviousData });
  // Lỗi từ đề thi chỉ có mã câu, nên lấy thêm nội dung câu hỏi
  const ids = (q.data?.data ?? []).flatMap((x) => (x.questionId ? [x.questionId] : []));
  const text = useQuery({
    queryKey: ["error-questions", ids.join()],
    enabled: ids.length > 0,
    staleTime: Infinity,
    queryFn: async () => Object.fromEntries(await Promise.all(ids.map(async (i) => [i, (await questionService.getOne(i).catch(() => null))?.prompt?.trim()] as const))),
  });
  const row = (x: UserErrorItem) => [
    (x.questionId && text.data?.[x.questionId]) || x.description || "Câu làm sai",
    x.wrongText || (x.correctedText ? `Đúng là: ${x.correctedText}` : "Mở để xem lại câu"),
    x.occurrenceCount,
    FROM[x.sourceType ?? ""] ?? "Luyện tập",
    x.questionId && !x.isResolved ? (
      <Btn key="b" kind="txt" size={44} href={`/path/errors/practice?id=${x.id}`}>
        Luyện
      </Btn>
    ) : x.isResolved ? (
      <span key="b" className="flex items-center gap-2 justify-end text-ok text-sm font-semibold">
        <Check size={16} aria-hidden /> Đã sửa
      </span>
    ) : null,
  ];
  return (
    <GuestGate title="Đăng nhập để xem sổ lỗi sai">
      <PageHead back="/path" title="Sổ lỗi sai" desc="Gom từ mọi bài học và đề thi." actions={tab === "OPEN" && !!q.data?.data.some((x) => x.questionId) && <Btn href="/path/errors/practice">Luyện 10 câu hay sai</Btn>} />
      <Tabs
        label="Trạng thái lỗi"
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(0);
        }}
        items={[
          { value: "OPEN", label: `Đang mắc${sum.data ? ` ${sum.data.open}` : ""}` },
          { value: "DONE", label: `Đã sửa được${sum.data ? ` ${sum.data.resolved}` : ""}` },
        ]}
      />
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty icon={Check} tone="ok" title={tab === "OPEN" ? "Bạn không mắc lỗi nào" : "Chưa có lỗi nào sửa xong"} action={tab === "OPEN" ? <Btn href="/exams">Làm một đề thi</Btn> : undefined}>
          {tab === "OPEN" ? "Câu sai trong bài học và đề thi sẽ tự vào đây." : "Làm đúng ở 3 ngày khác nhau thì lỗi chuyển sang đây."}
        </Empty>
      ) : (
        <>
          <Card className="p-3">
            <Table minWidth={680} caption="Các lỗi đã gặp" columns={[{ label: "Lỗi", width: 30 }, { label: "Ví dụ của bạn", width: 34 }, { label: "Số lần" }, { label: "Gặp ở" }, { label: "", align: "right" }]} rows={q.data.data.map(row)} />
          </Card>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="lỗi" />
          {tab === "OPEN" && <P>Làm đúng một lỗi ở 3 ngày khác nhau thì lỗi chuyển sang Đã sửa được.</P>}
        </>
      )}
    </GuestGate>
  );
}
