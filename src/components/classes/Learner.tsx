"use client";

import { Recorder } from "@/components/exam2/Recorder";
import { Area, Av, Bar, Btn, Card, Chip, Empty, ErrorState, Field, GuestGate, H2, IconBtn, KV, Modal, ModalActions, Mixed, Notice, P, SkeletonList, Stat, Table, Tabs, errorMessage, isNotReady, type BarTone } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { Link, useRouter } from "@/i18n/routing";
import type { Recording } from "@/lib/exercise/recorder";
import { examOf } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { assessmentService } from "@/services/assessment.service";
import { classApi, teachApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { AssignmentDetail, ClassAssignment, ClassFile, ClassRoom } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, GraduationCap, Megaphone, Paperclip, Route, School, Upload, Video, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { dayOf, dayTime, kindOf, num, pc, sortWork, stateOf, useClass } from "./data";

function JoinForm({ mine, big }: { mine: ClassRoom[]; big?: boolean }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const qc = useQueryClient();
  const router = useRouter();
  const join = useMutation({
    mutationFn: () => classApi.join(code),
    onSuccess: (c) => {
      void qc.invalidateQueries({ queryKey: ["my-classes"] });
      router.push(`/classes/${c.id}`);
    },
    onError: (e) => setErr(isNotReady(e) ? "Không có lớp nào dùng mã này. Kiểm tra lại với giáo viên nhé." : /đủ người|full/i.test(errorMessage(e, "")) ? "Lớp này đã đủ người. Nhờ giáo viên mở thêm chỗ." : errorMessage(e, "Chưa vào được lớp. Thử lại sau ít phút.")),
  });
  return (
    <form
      className={cn("flex items-center flex-wrap gap-3 items-start", big && "justify-center")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim() || join.isPending) return;
        const had = mine.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
        if (had) return setErr(`Bạn đang ở trong lớp ${had.name} rồi.`);
        setErr("");
        join.mutate();
      }}
    >
      <Field
        label="Mã lớp"
        placeholder="Ví dụ: 10A2-X7"
        autoComplete="off"
        autoCapitalize="characters"
        value={code}
        error={err || undefined}
        onChange={(e) => {
          setCode(e.target.value);
          setErr("");
        }}
        wrapClassName={cn("basis-64 grow", big && "max-w-90")}
        className={cn(big && "h-14 text-xl font-bold text-center tracking-wide")}
      />
      <Btn type="submit" size={big ? 56 : 48} loading={join.isPending} disabled={!code.trim()} className="sm:mt-7">
        Tham gia
      </Btn>
    </form>
  );
}

const TONES: BarTone[] = ["brand", "plum", "ok", "amber"];
function ClassCard({ c, i, teach }: { c: ClassRoom; i: number; teach?: boolean }) {
  const n = c.openAssignments ?? 0;
  return (
    <Link href={teach ? `/classes/${c.id}/teach` : `/classes/${c.id}`} className="flex flex-col gap-3.5 p-5 sm:p-6 rounded-[22px] bg-surface border border-line-2 no-underline text-ink hover:border-line transition-colors">
      <div className="flex items-center justify-between gap-2.5 items-start">
        <b className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold leading-[1.2]">{c.name}</b>
        {teach ? <Chip tone="brand">Bạn dạy</Chip> : n > 0 ? <Chip tone="gold">{n} bài cần nộp</Chip> : <Chip tone="ok">Nộp đủ bài</Chip>}
      </div>
      <span className="text-[15px] text-ink-2 leading-[1.55]">
        {teach ? `${c.memberCount ?? 0} học viên. Mã lớp ${c.code}` : (c.teacher?.name ?? "Giáo viên")}
        {c.schedule && (
          <>
            <br />
            {c.schedule}
          </>
        )}
        {!teach && c.nextDueAt && n > 0 && (
          <>
            <br />
            Hạn gần nhất {dayTime(c.nextDueAt)}
          </>
        )}
      </span>
      {!teach && c.onTimeRate != null && <Bar value={c.onTimeRate * 100} tone={TONES[i % TONES.length]} h={10} label="Nộp đúng hạn" />}
    </Link>
  );
}

export function ClassesPage() {
  const q = useQuery({ queryKey: ["my-classes"], queryFn: classApi.mine });
  const mine = (q.data?.memberships ?? []).flatMap((m) => (m.classroom ? [m.classroom] : []));
  const taught = q.data?.taught ?? [];
  const open = mine.reduce((n, c) => n + (c.openAssignments ?? 0), 0);
  const next = mine.flatMap((c) => (c.nextDueAt ? [c.nextDueAt] : [])).sort()[0];
  const rates = mine.flatMap((c) => (c.onTimeRate != null ? [c.onTimeRate] : []));
  return (
    <GuestGate title="Đăng nhập để vào lớp học">
      <PageHead back="/practice" title="Lớp học" desc="Vào lớp bằng mã do giáo viên cấp." />
      {q.isPending && <SkeletonList rows={3} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được danh sách lớp" />}
      {q.isSuccess && !mine.length && !taught.length && (
        <Card className="flex flex-col items-center text-center gap-5 p-8 sm:p-12">
          <span className="flex items-center justify-center size-21 flex-none rounded-full bg-brand-soft text-brand">
            <School size={40} aria-hidden />
          </span>
          <H2 className="text-[26px]">Bạn chưa ở lớp nào</H2>
          <P className="text-base max-w-110">Giáo viên gửi cho bạn một mã. Nhập mã đó là vào lớp ngay.</P>
          <div className="w-full">
            <JoinForm mine={[]} big />
          </div>
        </Card>
      )}
      {q.isSuccess && (mine.length > 0 || taught.length > 0) && (
        <>
          <Card>
            <JoinForm mine={mine} />
          </Card>
          {mine.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
              <Stat label="Lớp đang học" value={mine.length} />
              <Stat label="Bài cần nộp" value={open} hint={next && open ? `Gần nhất: ${dayTime(next)}` : undefined} tone={open ? "bad" : undefined} />
              <Stat label="Đã nộp đúng hạn" value={rates.length ? pc(rates.reduce((a, b) => a + b, 0) / rates.length) : "Chưa có"} />
            </div>
          )}
          {taught.length > 0 && (
            <>
              <H2>Lớp bạn dạy</H2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4.5">
                {taught.map((c, i) => (
                  <ClassCard key={c.id} c={c} i={i} teach />
                ))}
              </div>
              {mine.length > 0 && <H2>Lớp bạn học</H2>}
            </>
          )}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4.5">
            {mine.map((c, i) => (
              <ClassCard key={c.id} c={c} i={i} />
            ))}
          </div>
        </>
      )}
    </GuestGate>
  );
}

const MAX = 25 * 1024 * 1024;
const OK_FILE = /\.(pdf|docx?|jpe?g|png|webp|mp3|m4a|wav|ogg|webm|mp4)$/i;
const draftKey = (id: string) => `la-work-${id}`;

function SubmitModal({ a, onClose, classId }: { a: ClassAssignment; onClose: () => void; classId: string }) {
  const qc = useQueryClient();
  const toast = useToastStore((x) => x.addToast);
  const [text, setText] = useState(() => localStorage.getItem(draftKey(a.id)) ?? "");
  const [files, setFiles] = useState<ClassFile[]>([]);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const late = +new Date(a.dueAt) < Date.now();
  const add = async (list: FileList | null) => {
    setErr("");
    for (const f of [...(list ?? [])].slice(0, 10 - files.length)) {
      if (!OK_FILE.test(f.name)) {
        setErr(`Không nhận tệp ${f.name}. Dùng PDF, Word, ảnh, MP3 hoặc MP4.`);
        continue;
      }
      if (f.size > MAX) {
        setErr(`Tệp ${f.name} lớn hơn 25 MB. Nén lại rồi thử lần nữa.`);
        continue;
      }
      setBusy((n) => n + 1);
      try {
        const x = await classApi.upload(a.id, f);
        setFiles((l) => [...l, x]);
      } catch (e) {
        setErr(errorMessage(e, `Chưa tải được ${f.name}. Kiểm tra mạng rồi thử lại.`));
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (pick.current) pick.current.value = "";
  };
  const voice = async (r: Recording) => {
    const blob = await (await fetch(r.url)).blob();
    const x = await classApi.upload(a.id, new File([blob], "bai-noi.wav", { type: "audio/wav" }));
    setFiles((l) => [...l.filter((f) => !f.name.startsWith("bai-noi")), x]);
    if (r.transcript) setText((t) => t || r.transcript);
    return { hasAudio: true, text: r.transcript };
  };
  const send = useMutation({
    mutationFn: () => classApi.submit(a.id, { contentText: text.trim() || undefined, mediaAssetIds: files.length ? files.map((f) => f.id) : undefined }),
    onSuccess: () => {
      localStorage.removeItem(draftKey(a.id));
      toast("Đã nộp bài. Có điểm, bạn sẽ nhận thông báo.", "success");
      void qc.invalidateQueries({ queryKey: ["class", classId] });
      void qc.invalidateQueries({ queryKey: ["my-classes"] });
      onClose();
    },
    onError: (e) => setErr(errorMessage(e, "Chưa nộp được bài. Bài làm vẫn còn đây, thử lại sau ít phút.")),
  });
  return (
    <Modal open onClose={onClose} title={a.title} width={600} dismissible={!text && !files.length}>
      <div className="flex flex-col gap-4">
        {a.description && <p className="text-base leading-[1.55] whitespace-pre-line">{a.description}</p>}
        {late && <Notice tone="gold">Bài này đã quá hạn {dayTime(a.dueAt)}. Bạn vẫn nộp được, giáo viên sẽ thấy là nộp trễ.</Notice>}
        {a.assignmentType === "speaking" ? <Recorder prompt={a.description || a.title} prep={0} seconds={180} hint="Nói tối đa 3 phút. Bạn cũng có thể tải lên bản ghi có sẵn ở dưới." onChange={() => {}} onUpload={voice} /> : null}
        <Area label={a.assignmentType === "speaking" ? "Lời của bài nói (không bắt buộc)" : "Bài làm"} rows={a.assignmentType === "speaking" ? 3 : 7} maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} hint={text.trim() ? `${text.trim().split(/\s+/).length} từ` : undefined} />
        <div
          className={cn("flex flex-col items-center gap-2.5 p-5 rounded-[18px] text-center border-2 border-dashed", over ? "border-brand bg-brand-soft" : "border-mute")}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void add(e.dataTransfer.files);
          }}
        >
          <Upload size={26} aria-hidden />
          <span className="text-[15px]">Kéo tệp vào đây hoặc</span>
          <Btn kind="sec" size={44} loading={busy > 0} onClick={() => pick.current?.click()}>
            Chọn tệp
          </Btn>
          <span className="text-[13px] text-ink-2">PDF, Word, ảnh, MP3, MP4, tối đa 25 MB</span>
          <input ref={pick} type="file" multiple hidden aria-label="Chọn tệp" onChange={(e) => void add(e.target.files)} />
        </div>
        {files.map((f) => (
          <div key={f.id} className="flex items-center gap-2.5 px-3.5 py-2 rounded-[12px] bg-ground text-[15px]">
            <Paperclip size={17} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <IconBtn size={36} icon={X} label={`Bỏ ${f.name}`} onClick={() => setFiles(files.filter((x) => x.id !== f.id))} />
          </div>
        ))}
        {err && (
          <p role="alert" className="text-[15px] text-bad">
            {err}
          </p>
        )}
        <ModalActions>
          <Btn
            kind="sec"
            disabled={!text.trim()}
            onClick={() => {
              localStorage.setItem(draftKey(a.id), text);
              toast("Đã lưu nháp trên máy này.", "success");
              onClose();
            }}
          >
            Lưu nháp
          </Btn>
          <Btn loading={send.isPending} disabled={busy > 0 || (!text.trim() && !files.length)} onClick={() => send.mutate()}>
            Nộp bài
          </Btn>
        </ModalActions>
      </div>
    </Modal>
  );
}

function Work({ c }: { c: ClassRoom }) {
  const [doing, setDoing] = useState<ClassAssignment | null>(null);
  const router = useRouter();
  const toast = useToastStore((x) => x.addToast);
  const list = sortWork(c.assignments ?? []);
  const go = async (a: ClassAssignment) => {
    if (a.assignmentType === "learn_unit") return router.push("/learn");
    if (a.assignmentType !== "assessment") return setDoing(a);
    const paper = await assessmentService
      .list({}, 0, 200)
      .then((r) => r.data.find((x) => x.id === a.resourceId))
      .catch(() => undefined);
    if (!paper) return toast("Đề này hiện không mở được. Nhắn giáo viên của bạn nhé.", "error");
    router.push(`/practice/${examOf(paper.examType?.code)?.slug ?? paper.slug}/exam?paper=${paper.slug}`);
  };
  if (!list.length)
    return (
      <Empty icon={FileText} title="Lớp chưa có bài tập nào">
        Khi giáo viên giao bài, bạn sẽ nhận thông báo và thấy bài ở đây.
      </Empty>
    );
  return (
    <div className="flex flex-col gap-3.5">
      {list.map((a) => {
        const st = stateOf(a);
        const auto = ["learn_unit", "assessment"].includes(a.assignmentType);
        return (
          <div key={a.id} className="flex items-center flex-wrap justify-between gap-3.5 p-4.5 sm:p-5 rounded-[18px] bg-surface border border-line-2">
            <div className="flex flex-col gap-1.5 basis-70 grow min-w-0">
              <span className="flex items-center flex-wrap gap-2.5">
                <b className="text-[17px]">{a.title}</b>
                <Chip tone={st.tone}>{st.label}</Chip>
              </span>
              <span className="text-[15px] text-ink-2 leading-[1.5]">
                {kindOf(a.assignmentType)}. {a.mySubmission ? "" : `Hạn ${dayTime(a.dueAt)}. `}
                {st.note}
              </span>
            </div>
            {a.mySubmission ? (
              <Btn kind="sec" size={44} href={`/classes/${c.id}/work/${a.id}`}>
                {a.mySubmission.status === "graded" ? "Xem nhận xét" : "Xem"}
              </Btn>
            ) : (
              st.open && (
                <Btn size={44} onClick={() => void go(a)}>
                  {a.assignmentType === "learn_unit" ? "Vào học" : auto ? "Làm đề" : "Nộp bài"}
                </Btn>
              )
            )}
          </div>
        );
      })}
      {doing && <SubmitModal key={doing.id} a={doing} classId={c.id} onClose={() => setDoing(null)} />}
    </div>
  );
}

export type NewsRow = Awaited<ReturnType<typeof teachApi.announcements>>[number];
export const useNews = (id: string) => useQuery({ queryKey: ["class-news", id], queryFn: () => teachApi.announcements(id) });
export function News({ id }: { id: string }) {
  const q = useNews(id);
  if (q.isPending) return <SkeletonList rows={2} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data.length)
    return (
      <Empty icon={Megaphone} title="Chưa có thông báo">
        Lời nhắn của giáo viên cho cả lớp sẽ hiện ở đây.
      </Empty>
    );
  return (
    <>
      {q.data.map((n) => (
        <Card key={n.id} className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <Av name={n.author?.name} src={n.author?.avatarUrl} size={44} />
            <span className="flex flex-col gap-0.5 min-w-0 flex-1">
              <b className="text-[17px]">{n.title}</b>
              <span className="text-sm text-ink-2">
                {n.author?.name ?? "Giáo viên"}, {dayTime(n.createdAt)}
              </span>
            </span>
          </div>
          <p className="text-base leading-[1.6] whitespace-pre-line">{n.content}</p>
        </Card>
      ))}
    </>
  );
}

function Plan({ c }: { c: ClassRoom }) {
  const list = c.syllabus ?? [];
  if (!list.length)
    return (
      <Empty icon={Route} title="Lớp chưa có giáo trình">
        Giáo viên thêm giáo trình thì bạn thấy từng tuần học gì ở đây.
      </Empty>
    );
  return (
    <Card className="p-6 sm:p-7">
      {list.map((w, i) => (
        <div key={i} className="flex items-center items-stretch gap-5">
          <div className="flex flex-col items-center flex-none w-7">
            <span className={cn("size-6 flex-none rounded-full flex-none", w.status === "done" ? "bg-brand" : w.status === "current" ? "bg-surface border-5 border-brand" : "bg-surface border-4 border-mute")} />
            {i < list.length - 1 && <span className={cn("min-w-0 flex-1", w.status === "done" ? "bg-brand" : "bg-mute", "w-1.5")} />}
          </div>
          <div className="flex flex-col gap-1 min-w-0 flex-1 pb-7">
            <b className="text-[17px]">{w.topic}</b>
            <span className="text-[15px] text-ink-2">
              Tuần {w.week}, {{ done: "đã học", current: "đang học", upcoming: "sắp tới" }[w.status] ?? "sắp tới"}
            </span>
          </div>
        </div>
      ))}
    </Card>
  );
}

function Members({ c }: { c: ClassRoom }) {
  const q = useQuery({ queryKey: ["class-rank", c.id], queryFn: () => classApi.ranking(c.id), retry: false });
  const [ask, setAsk] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((x) => x.addToast);
  const leave = useMutation({
    mutationFn: () => teachApi.leave(c.id),
    onSuccess: () => {
      toast(`Bạn đã rời lớp ${c.name}.`, "success");
      void qc.invalidateQueries({ queryKey: ["my-classes"] });
      router.push("/classes");
    },
    onError: (e) => toast(errorMessage(e, "Chưa rời được lớp."), "error"),
  });
  return (
    <>
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.data?.length ? (
        <Card className="p-3">
          <Table
            caption="Xếp hạng trong lớp tuần này"
            minWidth={440}
            columns={[
              { label: "Hạng", width: 12 },
              { label: "Học viên", width: 38 },
              { label: "XP tuần này", width: 25, align: "right" },
              { label: "Nộp đúng hạn", width: 25, align: "right" },
            ]}
            rows={q.data.map((r, i) => [String(i + 1), r.isMe ? <b key="me">{r.person.name} (bạn)</b> : r.person.name, num(r.xp), pc(r.onTimeRate)])}
          />
        </Card>
      ) : (
        <Card className="flex flex-col gap-1">
          {q.data === null && <P>Giáo viên đang tắt bảng xếp hạng của lớp.</P>}
          {(c.members ?? []).map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-2.5 border-b border-line-2 last:border-0">
              <Av name={m.person?.name} src={m.person?.avatarUrl} />
              <span className="text-base font-semibold">{m.person?.name ?? "Học viên"}</span>
            </div>
          ))}
        </Card>
      )}
      <div>
        <Btn kind="txt" className="text-bad" onClick={() => setAsk(true)}>
          Rời lớp
        </Btn>
      </div>
      <Modal open={ask} onClose={() => setAsk(false)} title={`Rời lớp ${c.name}?`} width={440}>
        <P className="text-base">Bạn không còn thấy bài tập và thông báo của lớp. Muốn vào lại thì nhập mã lớp lần nữa.</P>
        <ModalActions className="pt-5">
          <Btn kind="sec" onClick={() => setAsk(false)}>
            Ở lại
          </Btn>
          <Btn kind="bad" loading={leave.isPending} onClick={() => leave.mutate()}>
            Rời lớp
          </Btn>
        </ModalActions>
      </Modal>
    </>
  );
}

const TABS = ["work", "news", "plan", "members"] as const;
type TabKey = (typeof TABS)[number];
const seenKey = (id: string) => `la-class-seen-${id}`;
export function ClassPage({ id }: { id: string }) {
  const q = useClass(id);
  const sp = useSearchParams();
  const router = useRouter();
  const tab = (TABS as readonly string[]).includes(sp.get("tab") ?? "") ? (sp.get("tab") as TabKey) : "work";
  const news = useNews(id);
  const [seen, setSeen] = useState(0);
  const latest = news.data?.[0] ? +new Date(news.data[0].createdAt) : 0;
  useEffect(() => {
    if (tab === "news" && latest) localStorage.setItem(seenKey(id), String(latest));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeen(Number(localStorage.getItem(seenKey(id))) || 0);
  }, [tab, latest, id]);
  const fresh = (news.data ?? []).filter((n) => +new Date(n.createdAt) > seen).length;
  const isTeacher = q.data?.isTeacher;
  if (q.isPending) return <SkeletonList rows={5} />;
  if (q.isError)
    return (
      <GuestGate>
        <PageHead back="/classes" title="Lớp học" />
        {isNotReady(q.error) ? (
          <Empty icon={School} title="Bạn không ở trong lớp này" action={<Btn href="/classes">Nhập mã lớp</Btn>}>
            Lớp đã đóng, hoặc bạn cần nhập mã lớp để vào.
          </Empty>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được lớp học" />
        )}
      </GuestGate>
    );
  const c = q.data;
  return (
    <GuestGate>
      <PageHead
        back="/classes"
        title={c.name}
        desc={[c.teacher?.name, c.schedule].filter(Boolean).join(". ")}
        actions={
          <>
            {isTeacher && (
              <Btn kind="sec" icon={GraduationCap} href={`/classes/${id}/teach`}>
                Trang giáo viên
              </Btn>
            )}
            {c.meetingLink && (
              <Btn icon={Video} href={c.meetingLink} external>
                Vào phòng học trực tuyến
              </Btn>
            )}
          </>
        }
      />
      <Tabs
        label="Mục của lớp"
        value={tab}
        onChange={(v) => router.replace(`/classes/${id}?tab=${v}`)}
        items={[
          { value: "work", label: "Bài tập" },
          { value: "news", label: fresh && tab !== "news" ? `Thông báo (${fresh} mới)` : "Thông báo" },
          { value: "plan", label: "Giáo trình" },
          { value: "members", label: "Thành viên" },
        ]}
      />
      {tab === "work" && <Work c={c} />}
      {tab === "news" && <News id={id} />}
      {tab === "plan" && <Plan c={c} />}
      {tab === "members" && <Members c={c} />}
    </GuestGate>
  );
}

/** Tô sáng những chỗ đã được chỉ ra trong bài. */
export function Marked({ text, marks }: { text: string; marks: string[] }) {
  const list = marks.filter((m) => m.trim()).map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!list.length) return <>{text}</>;
  return (
    <>
      {text.split(new RegExp(`(${list.join("|")})`, "g")).map((x, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-[4px] px-0.5 bg-gold-soft text-ink">
            {x}
          </mark>
        ) : (
          x
        ),
      )}
    </>
  );
}
export const Files = ({ list }: { list: ClassFile[] }) => (
  <div className="flex flex-col gap-2.5">
    {list.map((f) =>
      f.mimeType?.startsWith("audio") ? (
        <audio key={f.id} controls src={f.url} className="w-full" aria-label={f.name} />
      ) : (
        <div key={f.id}>
          <Btn kind="sec" size={44} icon={Paperclip} href={f.url} external>
            {f.name}
          </Btn>
        </div>
      ),
    )}
  </div>
);

function Feedback({ a, classId }: { a: AssignmentDetail; classId: string }) {
  const s = a.submission!;
  const graded = s.status === "graded";
  // Từ được giáo viên trích trong ngoặc kép thì tô sáng trong bài
  const quoted = [...(s.teacherFeedback ?? "").matchAll(/[“"]([^”"]{2,40})[”"]/g)].map((m) => m[1]);
  return (
    <>
      <PageHead back={`/classes/${classId}`} title={graded && s.score != null ? `${num(s.score)} trên ${num(a.maxScore)}` : "Đang chờ chấm"} desc={`${a.title}. Nộp ${dayOf(s.submittedAt)}${s.status === "late" ? ", nộp trễ" : ""}${s.gradedAt ? `, chấm ${dayOf(s.gradedAt)}` : ""}.`} />
      <TwoCol
        side={
          <Card className="flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <Av name={a.teacher?.name} src={a.teacher?.avatarUrl} size={44} />
              <b className="text-base">{a.teacher?.name ?? "Giáo viên"}</b>
            </div>
            {graded ? <p className="text-base leading-[1.65] whitespace-pre-line">{s.teacherFeedback || "Giáo viên không ghi nhận xét."}</p> : <P className="text-base">Giáo viên chưa chấm bài này. Có điểm, bạn sẽ nhận thông báo.</P>}
            {!!s.criteria?.length && <KV rows={s.criteria.map((x) => [x.name, `${num(x.score)}/${num(x.max)}`])} />}
          </Card>
        }
      >
        <Card className="flex flex-col gap-3 p-6 sm:p-7">
          <H2>Bài của bạn</H2>
          {s.contentText && (
            <p className="text-[17px] leading-[1.85] whitespace-pre-line">
              <Marked text={s.contentText} marks={quoted} />
            </p>
          )}
          {s.attachments.length > 0 && <Files list={s.attachments} />}
          {s.assessmentAttemptId && (
            <div>
              <Btn kind="sec" href={`/practice/attempts/${s.assessmentAttemptId}`}>
                Xem kết quả đề
              </Btn>
            </div>
          )}
          {!s.contentText && !s.attachments.length && !s.assessmentAttemptId && <P>Bài này tự ghi nhận khi bạn học xong, không cần nộp.</P>}
        </Card>
        {a.description && (
          <Card className="flex flex-col gap-2">
            <H2>Đề bài</H2>
            <p className="text-base leading-[1.6] whitespace-pre-line">
              <Mixed>{a.description}</Mixed>
            </p>
          </Card>
        )}
      </TwoCol>
    </>
  );
}
export function FeedbackPage({ classId, id }: { classId: string; id: string }) {
  const q = useQuery({ queryKey: ["work", id], queryFn: () => classApi.assignment(id) });
  if (q.isPending) return <SkeletonList rows={4} />;
  if (q.isError || !q.data.submission)
    return (
      <GuestGate>
        <PageHead back={`/classes/${classId}`} title={q.data?.title ?? "Bài tập"} />
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài này" /> : <Empty icon={FileText} title="Bạn chưa nộp bài này" action={<Btn href={`/classes/${classId}`}>Về lớp để nộp</Btn>} />}
      </GuestGate>
    );
  return (
    <GuestGate>
      <Feedback a={q.data} classId={classId} />
    </GuestGate>
  );
}
