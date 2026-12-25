"use client";

import { Area, Av, Bar, Btn, Card, Chip, Empty, ErrorState, Field, GuestGate, H2, IconBtn, ListRow, Modal, ModalActions, Notice, P, Segmented, Select, SkeletonList, Stat, Table, Tabs, ToggleRow, errorMessage } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { assessmentService } from "@/services/assessment.service";
import { learnApi, teachApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { ClassRoom, SyllabusWeek, TeachAssignment, TeachReportRow, TeachSubmission } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Copy, Download, Plus, Printer, Settings, Sparkles, Trash2, UserRoundX, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Files, Marked, News } from "./Learner";
import { dayOf, dayTime, kindOf, num, pc, useClass } from "./data";

export const SKILL_VI: Record<string, string> = { VOCABULARY: "Từ vựng", GRAMMAR: "Ngữ pháp", LISTENING: "Nghe", SPEAKING: "Nói", READING: "Đọc", WRITING: "Viết" };
const useToast = () => useToastStore((x) => x.addToast);

/* ---------- Tổng quan ---------- */
function Home({ id, c }: { id: string; c: ClassRoom }) {
  const q = useQuery({ queryKey: ["teach", id, "overview"], queryFn: () => teachApi.overview(id) });
  const toast = useToast();
  const qc = useQueryClient();
  const [sent, setSent] = useState<string[]>([]);
  const [news, setNews] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const remind = useMutation({
    mutationFn: (userId: string) => teachApi.remind(id, userId),
    onSuccess: (_, userId) => {
      setSent((l) => [...l, userId]);
      toast("Đã gửi lời nhắc.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được lời nhắc."), "error"),
  });
  const post = useMutation({
    mutationFn: () => teachApi.announce(id, { title: title.trim(), content: body.trim() }),
    onSuccess: () => {
      toast("Đã gửi thông báo cho cả lớp.", "success");
      setNews(false);
      setTitle("");
      setBody("");
      void qc.invalidateQueries({ queryKey: ["class-news", id] });
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được thông báo."), "error"),
  });
  if (q.isPending) return <SkeletonList rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const o = q.data;
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
        <Stat label="Học trong tuần" value={`${o.activeThisWeek} / ${o.memberCount}`} />
        <Stat label="Nộp đúng hạn" value={pc(o.onTimeRate)} />
        <Stat label="Chờ chấm" value={`${o.pendingGrading} bài`} tone={o.pendingGrading ? "amber" : undefined} />
      </div>
      <TwoCol
        side={
          <Card className="flex flex-col gap-1">
            <H2>Lớp hay sai</H2>
            {!o.weakPoints.length && <P>Chưa đủ câu trả lời trong 30 ngày để thống kê.</P>}
            {o.weakPoints.map((w) => (
              <div key={w.title} className="flex flex-col gap-2 py-2.5">
                <span className="flex items-center justify-between gap-2.5 text-[15px]">
                  <b className="font-semibold">{w.title}</b>
                  <span>sai {Math.round(w.errorRate * 100)}%</span>
                </span>
                <Bar value={w.errorRate * 100} tone="bad" label={w.title} />
              </div>
            ))}
          </Card>
        }
      >
        <Card className="flex flex-col gap-1">
          <H2>Cần để ý</H2>
          {!o.memberCount && <P>Lớp chưa có học viên. Gửi mã {c.code} cho các em để vào lớp.</P>}
          {o.memberCount > 0 && !o.attention.length && <P>Không có em nào nghỉ học lâu hoặc quá hạn nộp bài.</P>}
          {o.attention.map((a) => (
            <ListRow
              key={a.person.userId + a.reason}
              icon={UserRoundX}
              tone="bad"
              title={a.person.name}
              desc={a.reason === "INACTIVE" ? `${a.value} ngày chưa học` : `${a.value} bài quá hạn`}
              right={
                <Btn kind="sec" size={44} disabled={sent.includes(a.person.userId) || remind.isPending} onClick={() => remind.mutate(a.person.userId)}>
                  {sent.includes(a.person.userId) ? "Đã nhắn" : "Nhắn"}
                </Btn>
              }
            />
          ))}
        </Card>
        <div className="flex items-center flex-wrap justify-between gap-2.5">
          <H2>Thông báo của lớp</H2>
          <Btn kind="sec" size={44} icon={Plus} onClick={() => setNews(true)}>
            Viết thông báo
          </Btn>
        </div>
        <News id={id} />
      </TwoCol>
      <Modal open={news} onClose={() => setNews(false)} title="Thông báo cho cả lớp" width={520} dismissible={!title && !body}>
        <div className="flex flex-col gap-3.5">
          <Field label="Tiêu đề" required maxLength={255} value={title} onChange={(e) => setTitle(e.target.value)} />
          <Area label="Nội dung" required rows={5} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
          <ModalActions>
            <Btn kind="sec" onClick={() => setNews(false)}>
              Hủy
            </Btn>
            <Btn disabled={!title.trim() || !body.trim()} loading={post.isPending} onClick={() => post.mutate()}>
              Gửi
            </Btn>
          </ModalActions>
        </div>
      </Modal>
    </>
  );
}

/* ---------- Cài đặt lớp ---------- */
const WEEK: Record<SyllabusWeek["status"], string> = { done: "Đã học", current: "Đang học", upcoming: "Sắp tới" };
function ClassSettings({ c, onClose }: { c: ClassRoom; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [rank, setRank] = useState(c.showRanking !== false);
  const [link, setLink] = useState(c.meetingLink ?? "");
  const [when, setWhen] = useState(c.schedule ?? "");
  const [plan, setPlan] = useState<SyllabusWeek[]>(c.syllabus ?? []);
  const badLink = !!link.trim() && !/^https:\/\/\S+\.\S+/.test(link.trim());
  const put = (i: number, x: Partial<SyllabusWeek>) => setPlan(plan.map((w, k) => (k === i ? { ...w, ...x } : w)));
  const save = useMutation({
    mutationFn: () => teachApi.settings(c.id, { showRanking: rank, meetingLink: link.trim() || null, schedule: when.trim() || null, syllabus: plan.filter((w) => w.week > 0 && w.topic.trim()).map(({ week, topic, status }) => ({ week, topic, status })) }),
    onSuccess: () => {
      toast("Đã lưu cài đặt lớp.", "success");
      void qc.invalidateQueries({ queryKey: ["class", c.id] });
      void qc.invalidateQueries({ queryKey: ["my-classes"] });
      onClose();
    },
    onError: (e) => toast(errorMessage(e, "Chưa lưu được cài đặt."), "error"),
  });
  return (
    <Modal open onClose={onClose} title="Cài đặt lớp" width={640}>
      <div className="flex flex-col gap-4">
        <Field label="Lịch học" placeholder="Ví dụ: Thứ Ba và thứ Năm, 19:30" maxLength={200} value={when} onChange={(e) => setWhen(e.target.value)} />
        <Field label="Liên kết phòng học trực tuyến" type="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} error={badLink ? "Liên kết phải bắt đầu bằng https://" : undefined} />
        <ToggleRow title="Bảng xếp hạng trong lớp" desc="Tắt thì học viên chỉ thấy danh sách thành viên" checked={rank} onChange={setRank} />
        <div className="flex flex-col gap-2.5">
          <span className="text-[15px] font-semibold">Giáo trình theo tuần</span>
          {plan.map((w, i) => (
            <div key={i} className="flex items-center flex-wrap gap-2 p-3 rounded-[14px] bg-ground">
              <Field label={`Tuần, dòng ${i + 1}`} hideLabel type="number" min={1} max={200} wrapClassName="w-20" value={w.week || ""} onChange={(e) => put(i, { week: Math.min(200, Math.max(0, Math.round(Number(e.target.value)))) })} />
              <Field label={`Nội dung, dòng ${i + 1}`} hideLabel placeholder="Chào hỏi, giới thiệu" wrapClassName="basis-48 grow-2" maxLength={300} value={w.topic} onChange={(e) => put(i, { topic: e.target.value })} />
              <Select label={`Trạng thái, dòng ${i + 1}`} hideLabel wrapClassName="basis-32 grow" value={w.status} onChange={(e) => put(i, { status: e.target.value as SyllabusWeek["status"] })} options={Object.entries(WEEK).map(([value, label]) => ({ value, label }))} />
              <IconBtn icon={Trash2} label={`Xóa dòng ${i + 1}`} onClick={() => setPlan(plan.filter((_, k) => k !== i))} />
            </div>
          ))}
          <div>
            <Btn kind="sec" size={44} icon={Plus} onClick={() => setPlan([...plan, { week: Math.min(200, (plan.at(-1)?.week ?? 0) + 1), topic: "", status: "upcoming" }])}>
              Thêm dòng
            </Btn>
          </div>
        </div>
        <ModalActions>
          <Btn kind="sec" onClick={onClose}>
            Hủy
          </Btn>
          <Btn loading={save.isPending} disabled={badLink} onClick={() => save.mutate()}>
            Lưu
          </Btn>
        </ModalActions>
      </div>
    </Modal>
  );
}

/* ---------- Giao bài ---------- */
type Kind = "learn_unit" | "assessment" | "writing" | "speaking";
const pad = (n: number) => String(n).padStart(2, "0");
const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
function Assign({ id, c, onDone }: { id: string; c: ClassRoom; onDone: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>("learn_unit");
  const [pick, setPick] = useState<{ id: string; title: string } | null>(null);
  const [course, setCourse] = useState("");
  const [kw, setKw] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [who, setWho] = useState<string[] | null>(null);
  const [late, setLate] = useState(true);
  const [max, setMax] = useState("10");
  const [due, setDue] = useState(() => {
    const d = new Date(Date.now() + 3 * 864e5);
    d.setHours(23, 59, 0, 0);
    return localIso(d);
  });
  const courses = useQuery({ queryKey: ["courses-open"], queryFn: learnApi.courses, enabled: kind === "learn_unit" });
  const cid = course || courses.data?.[0]?.id;
  const path = useQuery({ queryKey: ["path", cid], queryFn: () => learnApi.path(cid), enabled: kind === "learn_unit" && !!cid });
  const exams = useQuery({ queryKey: ["papers-all"], queryFn: () => assessmentService.list({}, 0, 200), enabled: kind === "assessment" });
  const items =
    kind === "learn_unit"
      ? (path.data?.sections ?? []).flatMap((s) => s.units.map((u) => ({ id: u.id, title: `Đơn vị ${u.order}: ${u.title}`, desc: `${s.levelCode}, ${u.lessons.length} bài` })))
      : (exams.data?.data ?? []).map((a) => ({ id: a.id, title: a.title, desc: [a.examType?.name, a.durationSeconds ? `${Math.round(a.durationSeconds / 60)} phút` : ""].filter(Boolean).join(", ") }));
  const shown = items.filter((x) => x.title.toLowerCase().includes(kw.trim().toLowerCase()));
  const list = kind === "learn_unit" || kind === "assessment";
  const src = kind === "learn_unit" ? (courses.isPending ? courses : cid ? path : courses) : exams;
  const past = !due || +new Date(due) <= Date.now();
  const members = c.members ?? [];
  const send = useMutation({
    mutationFn: () => teachApi.createAssignment(id, { title: list ? pick!.title : title.trim(), description: note.trim() || undefined, assignmentType: kind, resourceId: list ? pick!.id : undefined, dueAt: new Date(due).toISOString(), maxScore: Number(max) || 10, allowLate: late, userIds: who ?? undefined }),
    onSuccess: () => {
      toast("Đã giao bài. Học viên nhận được thông báo.", "success");
      void qc.invalidateQueries({ queryKey: ["teach", id] });
      void qc.invalidateQueries({ queryKey: ["class", id] });
      onDone();
    },
    onError: (e) => toast(errorMessage(e, "Chưa giao được bài."), "error"),
  });
  const ready = (list ? !!pick : !!title.trim()) && !past && (who === null || who.length > 0);
  return (
    <TwoCol
      side={
        <Card className="flex flex-col gap-4">
          <H2>Hạn và lời dặn</H2>
          <Select label="Giao cho" value={who === null ? "ALL" : "SOME"} onChange={(e) => setWho(e.target.value === "ALL" ? null : [])} options={[{ value: "ALL", label: `Cả lớp, ${members.length} học viên` }, { value: "SOME", label: "Chọn từng em" }]} />
          {who !== null && (
            <div className="flex flex-col gap-0.5 max-h-56 overflow-y-auto">
              {members.map((m) => (
                <label key={m.id} className="flex items-center gap-2.5 text-[15px] cursor-pointer min-h-11">
                  <input type="checkbox" className="size-5 accent-[var(--brand)]" checked={who.includes(m.userId)} onChange={(e) => setWho(e.target.checked ? [...who, m.userId] : who.filter((x) => x !== m.userId))} />
                  {m.person?.name ?? "Học viên"}
                </label>
              ))}
            </div>
          )}
          <Field label="Hạn nộp" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} error={past ? "Hạn nộp phải ở tương lai." : undefined} />
          {kind !== "learn_unit" && <Field label="Thang điểm" type="number" min={1} max={1000} value={max} onChange={(e) => setMax(e.target.value)} />}
          {list && <Area label="Lời dặn" rows={3} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} />}
          <ToggleRow title="Cho nộp trễ" checked={late} onChange={setLate} />
          <Btn className="w-full" disabled={!ready} loading={send.isPending} onClick={() => send.mutate()}>
            Giao bài
          </Btn>
        </Card>
      }
    >
      <Card className="flex flex-col gap-4.5">
        <H2>Chọn nội dung</H2>
        <Segmented
          label="Loại bài"
          value={kind}
          onChange={(v) => {
            setKind(v);
            setPick(null);
            setKw("");
          }}
          items={[
            { value: "learn_unit", label: "Đơn vị" },
            { value: "assessment", label: "Đề thi" },
            { value: "writing", label: "Bài viết" },
            { value: "speaking", label: "Bài nói" },
          ]}
        />
        {list ? (
          <>
            {kind === "learn_unit" && <P>Tiến độ tự cập nhật khi học viên học trong đường học, không cần nộp.</P>}
            <div className="flex items-center flex-wrap gap-2.5">
              {kind === "learn_unit" && (courses.data?.length ?? 0) > 1 && <Select label="Khóa" hideLabel wrapClassName="basis-40 grow" value={cid} onChange={(e) => (setCourse(e.target.value), setPick(null))} options={courses.data!.map((x) => ({ value: x.id, label: x.title }))} />}
              <Field label="Tìm" hideLabel placeholder={kind === "learn_unit" ? "Tìm đơn vị" : "Tìm đề"} wrapClassName="basis-56 grow-2" value={kw} onChange={(e) => setKw(e.target.value)} />
            </div>
            {src.isPending ? (
              <SkeletonList rows={3} />
            ) : src.isError ? (
              <ErrorState error={src.error} onRetry={() => src.refetch()} />
            ) : !shown.length ? (
              <P>{items.length ? "Không có nội dung nào khớp." : kind === "learn_unit" ? "Chưa có khóa nào được xuất bản." : "Chưa có đề nào được xuất bản."}</P>
            ) : (
              <div role="radiogroup" aria-label="Nội dung cần giao" className="flex flex-col gap-2 max-h-130 overflow-y-auto pr-1">
                {shown.map((x) => (
                  <label key={x.id} className={cn("flex items-center gap-3.5 p-4 rounded-[16px] cursor-pointer border-2", pick?.id === x.id ? "border-brand bg-brand-soft" : "border-line-2")}>
                    <input type="radio" name="res" className="size-5.5 accent-[var(--brand)]" checked={pick?.id === x.id} onChange={() => setPick(x)} />
                    <span className="flex flex-col gap-0.75">
                      <b className="text-base font-semibold">{x.title}</b>
                      <span className="text-sm text-ink-2">{x.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <Field label="Tên bài" required maxLength={255} placeholder={kind === "writing" ? "Ví dụ: Viết: My weekend" : "Ví dụ: Ghi âm: Introduce yourself"} value={title} onChange={(e) => setTitle(e.target.value)} />
            <Area label="Đề bài và lời dặn" rows={6} maxLength={5000} placeholder={kind === "writing" ? "Viết khoảng 100 từ về cuối tuần của em." : "Nói khoảng một phút về bản thân."} value={note} onChange={(e) => setNote(e.target.value)} />
          </>
        )}
      </Card>
    </TwoCol>
  );
}

/* ---------- Chấm bài ---------- */
const STATUS: Record<string, [string, "ok" | "bad" | "gold" | "mute"]> = { graded: ["Đã chấm", "ok"], submitted: ["Chờ chấm", "gold"], late: ["Nộp trễ, chờ chấm", "gold"], missing: ["Quá hạn", "bad"], pending: ["Chưa nộp", "mute"] };
const round = (n: number) => Math.round(n * 2) / 2;
const splitMax = (max: number, kind: string) => {
  const a = round(max * 0.4);
  const b = round(max * 0.3);
  return [
    { name: "Nội dung", max: a },
    { name: kind === "speaking" ? "Phát âm" : "Ngữ pháp", max: b },
    { name: "Từ vựng", max: Math.round((max - a - b) * 100) / 100 },
  ];
};
const parse = (v: string) => Number(v.replace(",", "."));

function AttemptGrade({ id, max, onSuggest }: { id: string; max: number; onSuggest: (n: number) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["teach-attempt", id], queryFn: () => teachApi.attempt(id) });
  const [val, setVal] = useState<Record<string, { score?: string; feedback?: string }>>({});
  const save = useMutation({
    mutationFn: ({ qid, score, feedback }: { qid: string; score: number; feedback?: string }) => teachApi.gradeAnswer(id, qid, { score, feedback }),
    onSuccess: (r) => {
      qc.setQueryData(["teach-attempt", id], r);
      if (r.suggestedScore != null) onSuggest(r.suggestedScore);
      toast("Đã lưu điểm câu này.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa lưu được điểm."), "error"),
  });
  if (q.isPending) return <SkeletonList rows={2} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const a = q.data;
  return (
    <div className="flex flex-col gap-3.5">
      <P>
        Điểm bài làm: {num(a.totalScore)} trên {num(a.maxTotal)}, trong đó phần máy chấm là {num(a.objectiveScore)}.{a.suggestedScore != null ? ` Quy ra ${num(a.suggestedScore)} trên ${num(max)}.` : ""}
      </P>
      {a.answers.map((x) => {
        const v = val[x.attemptQuestionId] ?? {};
        const score = v.score ?? (x.score != null ? String(x.score).replace(".", ",") : "");
        const bad = score !== "" && !(parse(score) >= 0 && parse(score) <= x.maxScore);
        return (
          <div key={x.attemptQuestionId} className="flex flex-col gap-2.5 p-4 rounded-[16px] bg-ground">
            <b className="text-base leading-[1.5] whitespace-pre-line">
              Câu {x.questionNumber}. {x.prompt}
            </b>
            <p className="text-base leading-[1.65] whitespace-pre-line">{x.answerText || (x.hasAudio ? "Bài có bản ghi nhưng máy chưa chép được lời." : "Bỏ trống")}</p>
            {x.grading?.graderType === "AI" && <span className="text-sm text-ink-3">Điểm hiện tại do AI chấm</span>}
            <div className="flex items-center flex-wrap items-start gap-2.5">
              <Field label={`Điểm (${num(x.maxScore)})`} inputMode="decimal" wrapClassName="w-28" value={score} error={bad ? "Sai" : undefined} onChange={(e) => setVal({ ...val, [x.attemptQuestionId]: { ...v, score: e.target.value } })} />
              <Field label="Nhận xét" wrapClassName="basis-56 grow" value={v.feedback ?? x.feedback ?? ""} onChange={(e) => setVal({ ...val, [x.attemptQuestionId]: { ...v, feedback: e.target.value } })} />
              <Btn kind="sec" className="mt-7" disabled={score === "" || bad || save.isPending} onClick={() => save.mutate({ qid: x.attemptQuestionId, score: parse(score), feedback: v.feedback ?? x.feedback ?? undefined })}>
                Lưu câu
              </Btn>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Sheet({ a, row, onSkip, onSent }: { a: TeachAssignment; row: TeachSubmission; onSkip: () => void; onSent: () => void }) {
  const toast = useToast();
  const max = Number(a.maxScore) || 10;
  const parts = row.criteria?.length ? row.criteria : splitMax(max, a.assignmentType);
  const exam = a.assignmentType === "assessment";
  const [score, setScore] = useState<string[]>(() => parts.map((_, i) => (row.criteria?.[i] ? String(row.criteria[i].score).replace(".", ",") : "")));
  const [whole, setWhole] = useState(row.score != null ? String(row.score).replace(".", ",") : "");
  const [note, setNote] = useState(row.teacherFeedback ?? "");
  const [ai, setAi] = useState(row.aiSuggestion);
  const suggest = useMutation({
    mutationFn: () => teachApi.suggest(row.id!),
    onSuccess: (r) => (r.available ? setAi(r) : toast("AI chưa gợi ý được lúc này. Bạn chấm tay nhé.", "error")),
    onError: (e) => toast(errorMessage(e, "AI chưa gợi ý được."), "error"),
  });
  const badAt = (i: number) => score[i] !== "" && !(parse(score[i]) >= 0 && parse(score[i]) <= parts[i].max);
  const total = exam ? parse(whole) : score.reduce((n, x) => n + (parse(x) || 0), 0);
  const ready = exam ? whole !== "" && total >= 0 && total <= max : score.every((x, i) => x !== "" && !badAt(i));
  const send = useMutation({
    mutationFn: () => teachApi.grade(row.id!, { score: Math.round(total * 100) / 100, feedback: note.trim(), criteria: exam ? undefined : parts.map((p, i) => ({ name: p.name, max: p.max, score: parse(score[i]) })) }),
    onSuccess: () => {
      toast(`Đã gửi điểm cho ${row.person.name}.`, "success");
      onSent();
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được điểm."), "error"),
  });
  return (
    <Card className="flex flex-col gap-4.5">
      <div className="flex items-center flex-wrap justify-between gap-2.5">
        <H2>{row.person.name}</H2>
        <span className="text-[15px] text-ink-2">{row.submittedAt ? `Nộp ${dayTime(row.submittedAt)}` : ""}</span>
      </div>
      {row.contentText && (
        <p className="text-[17px] leading-[1.85] whitespace-pre-line">
          <Marked text={row.contentText} marks={(ai?.corrections ?? []).map((x) => x.wrong)} />
        </p>
      )}
      {!!row.attachments?.length && <Files list={row.attachments.map((f, i) => ({ id: String(i), name: f.name ?? "Tệp đính kèm", url: f.url, mimeType: (f as { mimeType?: string }).mimeType }))} />}
      {exam && <AttemptGrade id={row.id!} max={max} onSuggest={(n) => setWhole(String(n).replace(".", ","))} />}
      {!!row.contentText &&
        (ai ? (
          <div className="flex items-center items-start gap-3 p-4 rounded-[16px] bg-violet-soft">
            <Sparkles size={22} className="flex-none text-violet" aria-hidden />
            <div className="flex flex-col gap-1.5 text-[15px] leading-[1.55]">
              <span>
                AI gợi ý: {ai.comment} {ai.score != null && `Điểm đề xuất ${num(ai.score)}.`}
              </span>
              {ai.corrections?.map((x, i) => (
                <span key={i}>
                  “{x.wrong}” nên là “{x.right}”{x.note ? `. ${x.note}` : "."}
                </span>
              ))}
              {ai.comment && (
                <div>
                  <Btn kind="sec" size={40} onClick={() => setNote((n) => [n, ai.comment, ...(ai.corrections ?? []).map((x) => `“${x.wrong}” nên là “${x.right}”.`)].filter(Boolean).join("\n"))}>
                    Chép vào nhận xét
                  </Btn>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <Btn kind="sec" size={44} icon={Sparkles} loading={suggest.isPending} onClick={() => suggest.mutate()}>
              Nhờ AI đọc trước
            </Btn>
          </div>
        ))}
      {exam ? (
        <Field label={`Điểm bài tập (${num(max)})`} inputMode="decimal" wrapClassName="max-w-48" value={whole} onChange={(e) => setWhole(e.target.value)} error={whole !== "" && !(total >= 0 && total <= max) ? `Từ 0 đến ${num(max)}` : undefined} />
      ) : (
        <div className="flex items-center flex-wrap items-start gap-3.5">
          {parts.map((p, i) => (
            <Field key={p.name} label={`${p.name} (${num(p.max)})`} inputMode="decimal" wrapClassName="basis-28 grow" value={score[i]} error={badAt(i) ? `Từ 0 đến ${num(p.max)}` : undefined} onChange={(e) => setScore(score.map((x, k) => (k === i ? e.target.value : x)))} />
          ))}
        </div>
      )}
      <Area label="Nhận xét" rows={4} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex items-center flex-wrap justify-between gap-2.5">
        <span className="text-base font-bold">{ready ? `Tổng ${num(total)} trên ${num(max)}` : ""}</span>
        <div className="flex items-center flex-wrap gap-2.5">
          <Btn kind="sec" onClick={onSkip}>
            Bỏ qua
          </Btn>
          <Btn disabled={!ready} loading={send.isPending} onClick={() => send.mutate()}>
            {row.status === "graded" ? "Gửi lại điểm" : "Gửi điểm, sang bài sau"}
          </Btn>
        </div>
      </div>
    </Card>
  );
}

function Grade({ id }: { id: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const aid = sp.get("work");
  const list = useQuery({ queryKey: ["teach", id, "works"], queryFn: () => teachApi.assignments(id) });
  const subs = useQuery({ queryKey: ["teach", id, "subs", aid], queryFn: () => teachApi.submissions(aid!), enabled: !!aid });
  const [who, setWho] = useState<string | null>(null);
  if (list.isPending) return <SkeletonList rows={3} />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;
  if (!list.data.length)
    return (
      <Empty icon={ClipboardList} title="Chưa giao bài nào" action={<Btn href={`/classes/${id}/teach?tab=assign`}>Giao bài</Btn>}>
        Bài học viên nộp sẽ hiện ở đây để chấm.
      </Empty>
    );
  const a = list.data.find((x) => x.id === aid);
  if (!a)
    return (
      <Card className="py-2">
        {[...list.data]
          .sort((x, y) => y.submitted - y.graded - (x.submitted - x.graded))
          .map((x) => (
            <ListRow
              key={x.id}
              icon={ClipboardList}
              title={x.title}
              desc={`${kindOf(x.assignmentType)}. Hạn ${dayTime(x.dueAt)}. ${x.submitted} trên ${x.total} em đã nộp`}
              href={`/classes/${id}/teach?tab=grade&work=${x.id}`}
              right={x.submitted > x.graded ? <Chip tone="gold">{x.submitted - x.graded} bài chờ chấm</Chip> : <Chip tone="mute">{x.submitted ? "Chấm xong" : "Chưa ai nộp"}</Chip>}
            />
          ))}
      </Card>
    );
  const rows = [...(subs.data ?? [])].sort((x, y) => rank(x) - rank(y));
  const cur = rows.find((r) => r.person.userId === who) ?? rows.find((r) => ["submitted", "late"].includes(r.status)) ?? rows[0];
  const after = () => {
    const i = rows.indexOf(cur);
    const next = [...rows.slice(i + 1), ...rows.slice(0, i)].find((r) => ["submitted", "late"].includes(r.status));
    setWho(next?.person.userId ?? null);
  };
  return (
    <>
      <div className="flex items-center flex-wrap justify-between gap-2.5">
        <div className="flex flex-col gap-1">
          <H2>{a.title}</H2>
          <P>
            {a.submitted} trên {a.total} em đã nộp, {a.submitted - a.graded} bài chưa chấm.
          </P>
        </div>
        <Btn kind="sec" size={44} onClick={() => router.push(`/classes/${id}/teach?tab=grade`)}>
          Chọn bài khác
        </Btn>
      </div>
      {subs.isPending ? (
        <SkeletonList rows={4} />
      ) : subs.isError ? (
        <ErrorState error={subs.error} onRetry={() => subs.refetch()} />
      ) : !cur ? (
        <P>Lớp chưa có học viên.</P>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(240px,1fr)_minmax(0,2.5fr)]">
          <Card className="p-3 max-h-72 overflow-y-auto lg:max-h-none">
            {rows.map((r) => (
              <button key={r.person.userId} type="button" aria-current={r === cur} onClick={() => setWho(r.person.userId)} className={cn("flex items-center gap-3 w-full p-3 rounded-[14px] text-ink text-left cursor-pointer", r === cur ? "bg-brand-soft" : "hover:bg-line-2")}>
                <Av name={r.person.name} src={r.person.avatarUrl} size={38} />
                <span className="flex flex-col min-w-0 flex-1 min-w-0">
                  <span className="text-[15px] font-semibold truncate">{r.person.name}</span>
                  <span className="text-[13px] text-ink-3">{STATUS[r.status]?.[0]}</span>
                </span>
                <span className="text-sm text-ink-2">{r.status === "graded" && r.score != null ? num(r.score) : dayOf(r.submittedAt)}</span>
              </button>
            ))}
          </Card>
          {cur.id ? (
            a.assignmentType === "learn_unit" ? (
              <Card className="flex flex-col gap-2.5">
                <H2>{cur.person.name}</H2>
                <P className="text-base">
                  Đã học xong đơn vị ngày {dayOf(cur.submittedAt)}
                  {cur.score != null ? `, điểm bài kiểm tra ${num(cur.score)} trên ${num(a.maxScore)}` : ""}. Bài này tự ghi nhận, không cần chấm.
                </P>
              </Card>
            ) : (
              <Sheet
                key={cur.id}
                a={a}
                row={cur}
                onSkip={after}
                onSent={() => {
                  after();
                  void qc.invalidateQueries({ queryKey: ["teach", id] });
                }}
              />
            )
          ) : (
            <Card className="flex flex-col gap-2.5">
              <H2>{cur.person.name}</H2>
              <P className="text-base">{cur.status === "missing" ? "Em này quá hạn mà chưa nộp. Bạn có thể nhắn em ở trang Tổng quan." : `Chưa nộp, hạn tới ${dayTime(a.dueAt)}.`}</P>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
const rank = (r: TeachSubmission) => ({ submitted: 0, late: 0, graded: 1, missing: 2, pending: 3 })[r.status] ?? 4;

/* ---------- Báo cáo ---------- */
const HEAD = ["Học viên", "Đơn vị xong", "Phút học", "Đúng hạn", "Điểm TB (%)", "Yếu nhất"];
const cells = (r: TeachReportRow) => [r.person.name, num(r.unitsCompleted), num(r.minutes), pc(r.onTimeRate), r.averageScore == null ? "Chưa có" : num(r.averageScore), r.weakest ? (SKILL_VI[r.weakest] ?? r.weakest) : "Chưa rõ"];
const esc = (t: string) => t.replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]!);
function Report({ id, c }: { id: string; c: ClassRoom }) {
  const [month, setMonth] = useState(() => localIso(new Date()).slice(0, 7));
  const [one, setOne] = useState<TeachReportRow | null>(null);
  const q = useQuery({ queryKey: ["teach", id, "report", month], queryFn: () => teachApi.report(id, month) });
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    return { value: localIso(d).slice(0, 7), label: `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}` };
  });
  const label = months.find((m) => m.value === month)?.label ?? month;
  const save = () => {
    // Ô bắt đầu bằng = + - @ sẽ bị Excel hiểu là công thức, nên thêm dấu nháy đơn
    const safe = (x: string) => `"${(/^[=+\-@]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"`;
    const csv = "\ufeff" + [HEAD, ...(q.data ?? []).map(cells)].map((r) => r.map(safe).join(";")).join("\r\n");
    const el = document.createElement("a");
    el.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    el.download = `bao-cao-${c.code}-${month}.csv`;
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 5000);
  };
  const print = (r: TeachReportRow) => {
    const w = window.open("", "_blank");
    if (!w) return;
    const v = cells(r);
    w.document.write(
      `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Báo cáo ${esc(v[0])}</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:640px;margin:40px auto;color:#16213f}h1{font-size:26px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:12px 0;border-bottom:1px solid #d7dcea}td:last-child{text-align:right;font-weight:700}p{color:#4a5573;margin:0}</style><h1>${esc(v[0])}</h1><p>${esc(c.name)}, ${esc(label)}${c.teacher?.name ? `. Giáo viên: ${esc(c.teacher.name)}` : ""}</p><table>${HEAD.slice(1).map((h, i) => `<tr><td>${esc(h)}</td><td>${esc(v[i + 1])}</td></tr>`).join("")}</table></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  };
  return (
    <>
      <div className="flex items-center flex-wrap justify-between gap-3">
        <Select label="Tháng" hideLabel wrapClassName="w-52" value={month} onChange={(e) => setMonth(e.target.value)} options={months} />
        <Btn kind="sec" icon={Download} disabled={!q.data?.length} onClick={save}>
          Tải Excel
        </Btn>
      </div>
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.length ? (
        <Empty icon={Users} title="Lớp chưa có học viên">
          Gửi mã {c.code} cho học viên để các em vào lớp.
        </Empty>
      ) : (
        <Card className="p-3">
          <Table
            caption={`Báo cáo ${label}`}
            minWidth={640}
            columns={HEAD.map((x, i) => ({ label: x, width: [24, 16, 14, 14, 14, 18][i], align: i && i < 5 ? "right" : "left" }))}
            rows={q.data.map((r) => {
              const [n, ...rest] = cells(r);
              return [
                <button key="n" type="button" onClick={() => setOne(r)} className="font-semibold text-brand underline underline-offset-4 cursor-pointer min-h-11">
                  {n}
                </button>,
                ...rest,
              ];
            })}
          />
        </Card>
      )}
      {one && (
        <Modal open onClose={() => setOne(null)} title={one.person.name} width={480}>
          <P>
            {c.name}, {label.toLowerCase()}
          </P>
          <div className="flex flex-col py-3">
            {cells(one)
              .slice(1)
              .map((v, i) => (
                <div key={i} className="flex items-center justify-between gap-2.5 py-3 border-b border-line-2 text-base last:border-0">
                  <span className="text-ink-2">{HEAD[i + 1]}</span>
                  <b>{v}</b>
                </div>
              ))}
          </div>
          <ModalActions>
            <Btn icon={Printer} onClick={() => print(one)}>
              In báo cáo
            </Btn>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}

const TABS = ["home", "assign", "grade", "report"] as const;
type TabKey = (typeof TABS)[number];
export function TeachPage({ id }: { id: string }) {
  const q = useClass(id);
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [cfg, setCfg] = useState(false);
  const tab = (TABS as readonly string[]).includes(sp.get("tab") ?? "") ? (sp.get("tab") as TabKey) : "home";
  const go = (v: TabKey) => router.replace(`/classes/${id}/teach?tab=${v}`);
  if (q.isPending) return <SkeletonList rows={5} />;
  if (q.isError || !q.data.isTeacher)
    return (
      <GuestGate>
        <PageHead back="/classes" title="Trang giáo viên" />
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được lớp học" /> : <Notice tone="gold" action={<Btn size={44} href={`/classes/${id}`}>Về lớp học</Btn>}>Trang này chỉ dành cho giáo viên của lớp.</Notice>}
      </GuestGate>
    );
  const c = q.data;
  return (
    <GuestGate>
      <PageHead
        back="/classes"
        title={c.name}
        desc={`${c.memberCount ?? c.members?.length ?? 0} học viên. Mã lớp ${c.code}.${c.schedule ? ` ${c.schedule}.` : ""}`}
        actions={
          <>
            <IconBtn icon={Settings} label="Cài đặt lớp" outlined onClick={() => setCfg(true)} />
            <Btn kind="sec" icon={Copy} onClick={() => void navigator.clipboard.writeText(c.code).then(() => toast("Đã sao chép mã lớp.", "success"), () => toast(`Mã lớp là ${c.code}`, "info"))}>
              Sao chép mã
            </Btn>
            {tab !== "assign" && (
              <Btn icon={Plus} onClick={() => go("assign")}>
                Giao bài
              </Btn>
            )}
          </>
        }
      />
      <Tabs
        label="Mục của giáo viên"
        value={tab}
        onChange={go}
        items={[
          { value: "home", label: "Tổng quan" },
          { value: "assign", label: "Giao bài" },
          { value: "grade", label: "Chấm bài" },
          { value: "report", label: "Báo cáo" },
        ]}
      />
      {tab === "home" && <Home id={id} c={c} />}
      {tab === "assign" && <Assign id={id} c={c} onDone={() => go("home")} />}
      {tab === "grade" && <Grade id={id} />}
      {tab === "report" && <Report id={id} c={c} />}
      {cfg && <ClassSettings c={c} onClose={() => setCfg(false)} />}
    </GuestGate>
  );
}
