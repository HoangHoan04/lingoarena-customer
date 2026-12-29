"use client";

import { Av, Bar, Btn, Card, Empty, ErrorState, Field, H2, KV, Notice, P, Select, Skeleton, SkeletonList, TONE, errorMessage } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { Link, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { courseApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { VideoCourse } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, Clapperboard, Lock, Play, Search, Star } from "lucide-react";
import { useState } from "react";
import { countOf, isDone, learnHref, lessonsOf, levelOf, lookOf, metaOf, nextOf, priceOf, useCourse } from "./data";

export function Cover({ c, h = 130, className }: { c: VideoCourse; h?: number; className?: string }) {
  const { icon: I, tone } = lookOf(c.title);
  if (c.thumbnailUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.thumbnailUrl} alt="" className={cn("w-full object-cover rounded-[16px]", className)} style={{ height: h }} />;
  return (
    <div className={cn("flex items-center justify-center rounded-[16px]", TONE[tone], className)} style={{ height: h }}>
      <I size={Math.round(h * 0.42)} strokeWidth={1.3} aria-hidden />
    </div>
  );
}

function Continue() {
  const user = useAuthStore((x) => x.user);
  const q = useQuery({ queryKey: ["course-mine"], queryFn: courseApi.mine, enabled: !!user, retry: false });
  const e = q.data?.find((x) => x.course && x.status.toUpperCase() !== "COMPLETED" && (x.completedLessons ?? 0) < (x.lessonCount ?? Infinity));
  if (!e?.course) return null;
  const c = e.course;
  const n = e.lessonCount ?? 0;
  const k = e.completedLessons;
  return (
    <section className="flex items-center flex-wrap gap-5 p-5 sm:p-5.5 rounded-[22px] bg-surface border border-line-2">
      <span className="w-30 flex-none">
        <Cover c={c} h={84} />
      </span>
      <div className="flex flex-col gap-2.5 min-w-0 flex-1 min-w-55">
        <b className="text-lg">{c.title}</b>
        {k != null && n > 0 && <Bar value={(k / n) * 100} h={10} label={`Tiến độ ${c.title}`} />}
        <span className="text-sm text-ink-2">{k != null && n ? `Đã xong ${k} trên ${n} bài` : "Khóa bạn đang học"}</span>
      </div>
      <Btn href={e.lastLessonId ? learnHref(c.slug, e.lastLessonId) : `/courses/${c.slug}`}>Học tiếp</Btn>
    </section>
  );
}

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export function CoursesPage() {
  const [kw, setKw] = useState("");
  const [exam, setExam] = useState("ALL");
  const [lv, setLv] = useState("ALL");
  const [sort, setSort] = useState("HOT");
  const q = useQuery({ queryKey: ["courses"], queryFn: () => courseApi.list() });
  const all = q.data?.data ?? [];
  const exams = [...new Map(all.filter((c) => c.examType).map((c) => [c.examType!.code, c.examType!.name])).entries()];
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const inLevel = (c: VideoCourse) => {
    const a = LEVELS.indexOf(c.levelFrom ?? "");
    const b = LEVELS.indexOf(c.levelTo ?? c.levelFrom ?? "");
    const i = LEVELS.indexOf(lv);
    return i >= (a < 0 ? b : a) && i <= b && b >= 0;
  };
  const rows = all
    .filter((c) => (!kw.trim() || norm(`${c.title} ${c.shortDescription ?? ""}`).includes(norm(kw.trim()))) && (exam === "ALL" || c.examType?.code === exam) && (lv === "ALL" || inLevel(c)))
    .sort((a, b) => (sort === "HOT" ? (b.enrollmentCount ?? 0) - (a.enrollmentCount ?? 0) : sort === "NEW" ? +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0) : countOf(a) - countOf(b)));
  const filtered = !!kw.trim() || exam !== "ALL" || lv !== "ALL";
  return (
    <>
      <PageHead back="/practice" title="Khóa học video" desc="Bài giảng theo chủ đề, học lúc nào cũng được." />
      <Continue />
      {(all.length > 0 || q.isPending) && (
        <div className="flex items-center flex-wrap gap-3">
          <Field label="Tìm khóa học" hideLabel icon={Search} placeholder="Tìm khóa học" value={kw} onChange={(e) => setKw(e.target.value)} wrapClassName="basis-64 grow" />
          <Select label="Kỳ thi" hideLabel wrapClassName="basis-40" value={exam} onChange={(e) => setExam(e.target.value)} options={[{ value: "ALL", label: "Mọi kỳ thi" }, ...exams.map(([value, label]) => ({ value, label }))]} />
          <Select label="Trình độ" hideLabel wrapClassName="basis-40" value={lv} onChange={(e) => setLv(e.target.value)} options={[{ value: "ALL", label: "Mọi trình độ" }, ...LEVELS.map((x) => ({ value: x, label: x }))]} />
          <Select
            label="Sắp xếp"
            hideLabel
            wrapClassName="basis-44"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: "HOT", label: "Phổ biến nhất" },
              { value: "NEW", label: "Mới nhất" },
              { value: "SHORT", label: "Ngắn trước" },
            ]}
          />
        </div>
      )}
      {q.isPending && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      )}
      {q.isError && !q.data && <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được danh sách khóa học" />}
      {q.data && !rows.length && (
        <Empty
          icon={Clapperboard}
          title={filtered ? "Không có khóa nào khớp" : "Chưa có khóa học nào"}
          action={
            filtered ? (
              <Btn
                kind="sec"
                onClick={() => {
                  setKw("");
                  setExam("ALL");
                  setLv("ALL");
                }}
              >
                Bỏ bộ lọc
              </Btn>
            ) : (
              <Btn href="/learn">Về đường học</Btn>
            )
          }
        >
          {filtered ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khóa." : "Khóa học video sẽ hiện ở đây khi được xuất bản. Trong lúc chờ, đường học vẫn có bài mỗi ngày."}
        </Empty>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5">
        {rows.map((c) => {
          const pr = priceOf(c);
          return (
            <Link key={c.id} href={`/courses/${c.slug}`} className="flex flex-col gap-3 p-4 pb-5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line transition-colors">
              <Cover c={c} />
              <b className="text-lg leading-[1.35]">{c.title}</b>
              <span className="text-[15px] text-ink-2">{[levelOf(c), `${countOf(c)} bài`].filter(Boolean).join(", ")}</span>
              <span className={cn("text-base font-bold", pr.free && "text-ok", "mt-auto")}>
                {pr.text}
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}

/** Mô tả có dòng bắt đầu bằng gạch đầu dòng thì tách thành danh sách "học xong làm được". */
function aboutOf(c: VideoCourse) {
  const lines = (c.description ?? "").replace(/<[^>]+>/g, "\n").split("\n").map((x) => x.trim()).filter(Boolean);
  const isItem = (x: string) => /^[-•*]\s+/.test(x);
  return { goals: lines.filter(isItem).map((x) => x.replace(/^[-•*]\s+/, "")), text: lines.filter((x) => !isItem(x)) };
}

export function CoursePage({ id: slug }: { id: string }) {
  const q = useCourse(slug);
  const qc = useQueryClient();
  const router = useRouter();
  const user = useAuthStore((x) => x.user);
  const toast = useToastStore((x) => x.addToast);
  const join = useMutation({
    mutationFn: (id: string) => courseApi.enroll(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["course", slug] });
      void qc.invalidateQueries({ queryKey: ["course-mine"] });
      const first = q.data && lessonsOf(q.data)[0];
      if (first) router.push(learnHref(slug, first.id));
    },
    onError: (e) => toast(errorMessage(e, "Chưa ghi danh được. Thử lại sau ít phút."), "error"),
  });
  if (q.isPending) return <SkeletonList rows={5} />;
  if (!q.data)
    return (
      <>
        <PageHead back="/courses" title="Khóa học" />
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Không mở được khóa học này" />
      </>
    );
  const c = q.data;
  const all = lessonsOf(c);
  const pr = priceOf(c);
  const mine = !!c.enrollment;
  const done = all.filter((l) => isDone(c, l.id)).length;
  const next = nextOf(c);
  const trial = all.find((l) => l.isPreview);
  const about = aboutOf(c);
  const quizzes = all.filter((l) => (l.blockTypes ?? l.blocks?.map((b) => b.blockType) ?? []).some((t) => t.toUpperCase() === "QUIZ")).length;
  const reviews = (c.reviews ?? []).filter((r) => r.comment?.trim());
  const { icon: I, tone } = lookOf(c.title);
  return (
    <>
      <PageHead back="/courses" title={c.title} desc={[`${all.length} bài học`, levelOf(c) && `trình độ ${levelOf(c)}`].filter(Boolean).join(", ") + "." + (c.instructorName ? ` Giảng viên: ${c.instructorName}.` : "")} />
      <TwoCol
        sideFirst
        side={
          <Card className="flex flex-col gap-3.5">
            {mine ? (
              <>
                <b className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold">{done === all.length && done > 0 ? "Bạn đã học xong" : "Bạn đang học khóa này"}</b>
                <Bar value={all.length ? (done / all.length) * 100 : 0} h={10} label="Tiến độ khóa học" />
                <span className="text-[15px] text-ink-2">
                  Xong {done} trên {all.length} bài
                </span>
                {done === all.length && done > 0 ? (
                  <Btn size={56} className="w-full" href={`/courses/${slug}/done`}>
                    Nhận giấy xác nhận
                  </Btn>
                ) : (
                  next && (
                    <Btn size={56} className="w-full" href={learnHref(slug, next.id)}>
                      Học tiếp
                    </Btn>
                  )
                )}
              </>
            ) : (
              <>
                <span className={cn("font-heading tracking-[-0.01em] text-balance font-extrabold leading-[1.15]", pr.open && !pr.free ? "text-[22px]" : "text-[34px]", pr.free && "text-ok")}>{pr.text}</span>
                {pr.open ? (
                  user ? (
                    <Btn size={56} className="w-full" disabled={join.isPending || !all.length} onClick={() => join.mutate(c.id)}>
                      {pr.free ? "Vào học miễn phí" : "Vào học"}
                    </Btn>
                  ) : (
                    <Btn size={56} className="w-full" href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`}>
                      Đăng nhập để vào học
                    </Btn>
                  )
                ) : (
                  <Btn size={56} className="w-full" href={`/support/new?subject=${encodeURIComponent(`Đăng ký khóa ${c.title}`)}&ref=${c.id}`}>
                    Đăng ký học
                  </Btn>
                )}
                {!pr.open && <Notice tone="gold">Khóa có phí chưa trả tiền trực tiếp trên web được. Bấm Đăng ký học để gửi yêu cầu, chúng tôi mở khóa cho bạn sau khi nhận tiền.</Notice>}
                {trial && (
                  <Btn kind="sec" className="w-full" href={learnHref(slug, trial.id)}>
                    Học thử bài đầu
                  </Btn>
                )}
              </>
            )}
            <KV
              rows={[
                ["Số bài", `${all.length} bài`],
                ...(quizzes ? ([["Bài tập", `${quizzes} bài có câu hỏi`]] as [string, string][]) : []),
                ...(c.estimatedMinutes ? ([["Thời lượng", c.estimatedMinutes >= 60 ? `${Math.floor(c.estimatedMinutes / 60)} giờ ${c.estimatedMinutes % 60 || ""}${c.estimatedMinutes % 60 ? " phút" : ""}`.trim() : `${c.estimatedMinutes} phút`]] as [string, string][]) : []),
                ...(c.enrollmentCount ? ([["Đang học", `${c.enrollmentCount.toLocaleString("vi-VN")} người`]] as [string, string][]) : []),
              ]}
            />
          </Card>
        }
      >
        <div className={cn("relative flex items-center justify-center rounded-[22px] overflow-hidden aspect-[16/8]", !c.thumbnailUrl && TONE[tone])}>
          {c.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.thumbnailUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <I className="w-1/6 h-auto max-sm:-mt-12" strokeWidth={1.1} aria-hidden />
          )}
          {trial && (
            <Link href={learnHref(slug, trial.id)} className="absolute flex items-center gap-2.5 h-13 px-5 rounded-[14px] bg-white text-ink-fixed text-base font-bold no-underline bottom-5 text-ink-fixed">
              <Play size={20} aria-hidden />
              Xem thử{trial.estimatedMinutes ? `, ${trial.estimatedMinutes} phút` : ""}
            </Link>
          )}
        </div>
        {(about.text.length > 0 || c.shortDescription) && (
          <Card className="flex flex-col gap-2">
            <H2>Giới thiệu</H2>
            {(about.text.length ? about.text : [c.shortDescription!]).map((t) => (
              <P key={t} className="text-base">
                {t}
              </P>
            ))}
          </Card>
        )}
        {about.goals.length > 0 && (
          <Card className="flex flex-col gap-2">
            <H2>Học xong bạn làm được</H2>
            {about.goals.map((x) => (
              <span key={x} className="flex items-center items-start gap-2.5 text-base leading-[1.55] py-1">
                <Check size={20} className="text-ok flex-none mt-0.5" aria-hidden />
                {x}
              </span>
            ))}
          </Card>
        )}
        <Card className="flex flex-col gap-2">
          <H2>Nội dung</H2>
          {!all.length && <P>Khóa này chưa có bài nào.</P>}
          {c.sections?.map((s, i) => (
            <details key={s.id} open={i === 0} className="border-b border-line-2 last:border-0 py-1">
              <summary className="flex items-center justify-between gap-2.5 text-[17px] font-semibold min-h-13 cursor-pointer">
                {s.title}
                <span className="text-sm font-medium text-ink-2 whitespace-nowrap">{s.lessons.length} bài</span>
              </summary>
              {s.lessons.map((l) => {
                const open = mine || l.isPreview;
                const body = (
                  <>
                    {isDone(c, l.id) ? <CheckCircle2 size={18} className="text-ok flex-none" aria-label="Đã xong" /> : open ? <Play size={17} className="flex-none" aria-hidden /> : <Lock size={17} className="flex-none text-ink-3" aria-label="Chưa mở" />}
                    <span className="min-w-0 flex-1">{l.title}</span>
                    <span className="text-sm text-ink-2">{metaOf(l)}</span>
                    {!mine && l.isPreview && <span className="text-[15px] font-semibold text-brand">Xem thử</span>}
                  </>
                );
                return open ? (
                  <Link key={l.id} href={learnHref(slug, l.id)} className="flex items-center gap-3 pl-3 pr-2 text-[15px] no-underline text-ink rounded-[10px] min-h-12 hover:bg-line-2">
                    {body}
                  </Link>
                ) : (
                  <div key={l.id} className="flex items-center gap-3 pl-3 pr-2 text-[15px] min-h-12">
                    {body}
                  </div>
                );
              })}
            </details>
          ))}
        </Card>
        <Card className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2.5">
            <H2>Đánh giá</H2>
            {Number(c.ratingAvg) > 0 && (
              <span className="flex items-center gap-1.5 text-base font-bold">
                <Star size={18} className="fill-gold text-gold" aria-hidden />
                {Number(c.ratingAvg).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
              </span>
            )}
          </div>
          {!reviews.length && <P>Chưa có nhận xét nào. Học xong khóa, bạn có thể viết nhận xét đầu tiên.</P>}
          {reviews.slice(0, 20).map((r) => (
            <div key={r.id} className="flex items-center items-start gap-3.5 py-3 border-b border-line-2 last:border-0">
              <Av name={r.person?.name ?? "Học viên"} src={r.person?.avatarUrl} />
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <b className="text-[15px]">{r.person?.name ?? "Học viên"}</b>
                <span className="text-[13px] text-ink-3">
                  {r.rating} trên 5 sao, {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                </span>
                <P>{r.comment}</P>
              </div>
            </div>
          ))}
        </Card>
      </TwoCol>
    </>
  );
}
