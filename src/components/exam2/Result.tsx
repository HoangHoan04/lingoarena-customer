"use client";

import { Buddy } from "@/components/cast/Buddy";
import { Bar, Btn, Card, Chip, Empty, ErrorState, GuestGate, H1, H2, ListRow, Mixed, Notice, P, Pills, Select, SkeletonList, errorMessage, type BarTone } from "@/components/kit";
import { answerText, isAnswered } from "@/components/question/AnswerInput";
import { PageHead } from "@/components/shell";
import { skillOf } from "@/lib/exams";
import { cn } from "@/lib/utils";
import { questionService } from "@/services/question.service";
import { examApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import { useQuery } from "@tanstack/react-query";
import { Check, FileText, Play, Repeat, Route, Target, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { SOLID } from "./Hub";
import type { SpeakAnswer } from "./Recorder";
import { pending, subjective, usePaper, vn, type Paper, type Slot } from "./data";

const right = (s: Slot) => s.row.answer?.isCorrect === true;
/** Gộp theo phần nhỏ (Part 1, Part 2) nếu đề có khai báo, không thì theo phần thi. */
function groups(p: Paper) {
  const map = new Map<string, { name: string; skill?: string; list: Slot[] }>();
  for (const s of p.slots) {
    const sec = p.sections[s.section];
    const name = s.q.examSection?.name || sec.title;
    const g = map.get(name) ?? { name, skill: sec.skill, list: [] };
    g.list.push(s);
    map.set(name, g);
  }
  return [...map.values()].map((g) => {
    const auto = g.list.filter((s) => !subjective(s));
    const own = g.list.filter(subjective);
    const scored = own.filter((s) => (s.row.answer?.gradingStatus ?? "").toUpperCase() === "COMPLETED" && s.row.answer?.scoreAwarded != null);
    const ok = auto.filter(right).length;
    const avg = scored.length ? scored.reduce((n, s) => n + Number(s.row.answer!.scoreAwarded), 0) / scored.length : null;
    return { ...g, auto, own, ok, avg, pc: auto.length ? (ok / auto.length) * 100 : avg };
  });
}
const SKILL_VI: Record<string, string> = { LISTENING: "Nghe", READING: "Đọc", WRITING: "Viết", SPEAKING: "Nói", GRAMMAR: "Ngữ pháp" };
const toneOf = (pc: number): BarTone => (pc < 50 ? "bad" : pc < 70 ? "gold" : "ok");

function Waiting({ p, onSkip }: { p: Paper; onSkip: () => void }) {
  return (
    <div className="flex items-center justify-center py-6 sm:py-8">
      <section className="flex flex-col gap-5.5 max-w-160 w-full p-5 sm:p-9 rounded-[28px] bg-surface border border-line-2">
        <div className="flex flex-col items-center text-center gap-3">
          <H1>Đã nộp bài</H1>
          <P className="text-[17px]">Phần trắc nghiệm có điểm ngay. Phần nói và viết đang chấm.</P>
        </div>
        <div>
          {groups(p).map((g) => {
            const wait = g.own.some((s) => pending(p).includes(s));
            return <ListRow key={g.name} icon={FileText} title={g.name} desc={wait ? "Đang chờ chấm" : g.auto.length ? `Đúng ${g.ok} trên ${g.auto.length}` : g.avg != null ? `${vn(g.avg)} điểm` : "Bỏ trống"} right={<Chip tone={wait ? "gold" : "ok"} icon={wait ? undefined : Check}>{wait ? "Đang chấm" : "Xong"}</Chip>} />;
          })}
        </div>
        <P className="text-center">Bạn rời trang được, chấm xong sẽ có thông báo.</P>
        <div className="flex items-center flex-wrap justify-center gap-2.5">
          <Btn onClick={onSkip}>Xem phần đã có điểm</Btn>
          <Btn kind="sec" href="/exams">
            Về Luyện thi
          </Btn>
        </div>
      </section>
    </div>
  );
}

export function ExamResult({ id }: { id: string }) {
  const q = usePaper(id, true);
  const [skip, setSkip] = useState(false);
  const fresh = useSearchParams().get("new");
  if (q.isPending) return <GuestGate><SkeletonList rows={5} /></GuestGate>;
  if (q.isError)
    return (
      <GuestGate>
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được kết quả" />
      </GuestGate>
    );
  const p = q.data;
  const wait = pending(p);
  if (wait.length && fresh && !skip) return <Waiting p={p} onSkip={() => setSkip(true)} />;
  const e = p.exam;
  const back = e ? `/practice/${e.slug}` : "/exams";
  if (p.attempt.status.toUpperCase() === "EXPIRED")
    return (
      <Empty icon={FileText} title="Lượt thi này đã hết giờ" action={<Btn href={p.info ? `${back}/exam?paper=${p.info.slug}` : back}>Làm lại đề</Btn>}>
        Bài chưa được nộp trước khi hết giờ nên không có điểm.
      </Empty>
    );
  const gs = groups(p);
  const auto = p.slots.filter((s) => !subjective(s));
  const ok = auto.filter(right).length;
  const conv = Number(p.attempt.convertedScore) || 0;
  const pass = Number(p.info?.passingScore) || 0;
  const weak = [...gs].filter((g) => g.pc != null).sort((a, b) => a.pc! - b.pc!)[0];
  const wrong = auto.length - ok;
  const mins = p.attempt.submittedAt ? Math.max(1, Math.round((+new Date(p.attempt.submittedAt) - +new Date(p.attempt.startedAt)) / 60000)) : null;
  return (
    <GuestGate>
      <PageHead
        back={back}
        title={`Kết quả ${p.info?.title ?? p.attempt.assessment?.title ?? "bài thi"}`}
        desc={`Làm ngày ${new Date(p.attempt.submittedAt ?? p.attempt.startedAt).toLocaleDateString("vi-VN")}${mins ? `, trong ${mins} phút` : ""}.`}
        actions={
          <>
            <Btn kind="sec" href={`/practice/attempts/${id}/review`}>
              Xem đáp án
            </Btn>
            {wrong > 0 && <Btn href="/path/errors">Ôn các câu sai</Btn>}
          </>
        }
      />
      {wait.length > 0 && <Notice tone="gold">Còn {wait.length} câu nói và viết đang chấm. Trang này tự cập nhật.</Notice>}
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr] items-start">
        <section className={cn("flex flex-col justify-center gap-2.5 p-6 sm:p-8 rounded-[28px] text-on-brand min-h-57.5 relative overflow-hidden", SOLID[e?.tone ?? "brand"])}>
          <span className="text-base font-semibold">{conv ? "Điểm ước lượng" : "Trắc nghiệm đúng"}</span>
          <span className="font-heading tracking-[-0.01em] text-balance text-[64px] font-extrabold leading-[1]">{conv ? vn(conv) : ok}</span>
          <span className="text-base leading-[1.55]">{conv ? (pass ? (conv >= pass ? `Đạt, mốc đạt là ${vn(pass)}` : `Mốc đạt là ${vn(pass)}`) : `Đúng ${ok} trên ${auto.length} câu trắc nghiệm`) : `trên ${auto.length} câu`}</span>
          <Buddy who="khoa" bust mood={pass && conv >= pass ? "mung" : "covu"} size={120} className="absolute right-4 bottom-0 max-sm:opacity-0" />
        </section>
        <Card className="flex flex-col gap-1">
          <H2>Từng phần</H2>
          {gs.map((g) => (
            <div key={g.name} className="flex items-center flex-wrap gap-3.5 py-3.5 border-b border-line-2 last:border-0">
              <span className="text-base font-semibold basis-36 grow">{g.name}</span>
              <span className="basis-40 grow-2">{g.pc != null && <Bar value={g.pc} tone={toneOf(g.pc)} h={10} label={g.name} />}</span>
              <b className="text-base min-w-22 text-right tabular-nums">{g.auto.length ? `${g.ok}/${g.auto.length}` : g.avg != null ? vn(g.avg) : g.own.some((s) => wait.includes(s)) ? "Đang chấm" : "Bỏ trống"}</b>
            </div>
          ))}
        </Card>
      </div>
      {!!p.attempt.sectionScores?.length && (
        <Card className="flex flex-col gap-1">
          <H2>Quy ra thang điểm {e?.name ?? "của kỳ thi"}</H2>
          {p.attempt.sectionScores.map((x) => (
            <ListRow
              key={x.skillCode}
              icon={Target}
              title={x.score != null ? `${SKILL_VI[skillOf(x.skillCode) ?? ""] ?? x.skillCode}: ${x.isApproximate ? `khoảng ${vn(x.score)} trở lên` : vn(x.score)}` : `${SKILL_VI[skillOf(x.skillCode) ?? ""] ?? x.skillCode}: dưới mức thấp nhất trong bảng công bố`}
              desc={`Đúng ${x.correct} trên ${x.total} câu.${x.nextScore != null && x.nextCorrect != null ? ` Đúng ${x.nextCorrect} câu thì tới ${vn(x.nextScore)}.` : ""}`}
              right={
                x.sourceUrl ? (
                  <a href={x.sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand underline">
                    Nguồn
                  </a>
                ) : undefined
              }
            />
          ))}
        </Card>
      )}
      <Card className="flex flex-col gap-1">
        <H2>Nên làm gì tiếp</H2>
        {weak && weak.pc! < 100 && (
          <ListRow
            icon={Target}
            tone="bad"
            title={`${weak.name} là chỗ dễ tăng điểm nhất`}
            desc={weak.auto.length ? `Sai hoặc bỏ trống ${weak.auto.length - weak.ok} câu` : "Xem nhận xét từng câu rồi làm lại"}
            right={
              <Btn kind="sec" size={44} href={e ? `/practice/${e.slug}/drill?skill=${weak.skill ?? skillOf(weak.name) ?? "READING"}` : "/practice"}>
                Mở
              </Btn>
            }
          />
        )}
        {wrong > 0 && <ListRow icon={Repeat} tone="violet" title={`Ôn ${wrong} câu chưa đúng`} desc="Các câu này đã vào Sổ lỗi sai" right={<Btn kind="sec" size={44} href="/path/errors">Mở</Btn>} />}
        <ListRow icon={Route} title="Lộ trình tới mục tiêu" desc="Xếp việc mỗi ngày theo điểm bạn cần" right={<Btn kind="sec" size={44} href="/path">Mở</Btn>} />
      </Card>
      <p className="text-sm text-ink-2 leading-[1.55]">Điểm tham khảo, không thay cho kết quả thi chính thức.</p>
    </GuestGate>
  );
}

function OpenAnswer({ slot: s, id }: { slot: Slot; id: string }) {
  const toast = useToastStore((x) => x.addToast);
  const a = s.row.answer?.answerJson as SpeakAnswer | undefined;
  const g = s.row.grading;
  const old = s.row.answer?.feedbackJson as { generalFeedback?: string; items?: { code: string; name?: string; score?: number; comment?: string }[] } | null | undefined;
  const f: { text?: string | null; items?: { code?: string; name?: string; score?: number; max?: number; comment?: string }[] } = g ? { text: g.feedback, items: g.criteria } : { text: old?.generalFeedback, items: old?.items };
  return (
    <>
      <div className="p-4 rounded-[14px] bg-ground text-base leading-[1.7] whitespace-pre-line">{a?.text || a?.transcript || (a?.hasAudio ? "Máy chưa chép được lời, bạn nghe lại bản ghi." : "Bỏ trống")}</div>
      {a?.hasAudio && (
        <div>
          <Btn kind="sec" size={44} icon={Play} onClick={() => void examApi.audio(id, s.id).then((u) => new Audio(u).play()).catch((e) => toast(errorMessage(e, "Chưa mở được bản ghi."), "error"))}>
            Nghe lại bài nói
          </Btn>
        </div>
      )}
      {s.row.answer?.scoreAwarded != null && (s.row.answer.gradingStatus ?? "").toUpperCase() === "COMPLETED" && (
        <p className="text-base">
          Điểm ước lượng: <b>{vn(Number(s.row.answer.scoreAwarded))}</b>
        </p>
      )}
      {f.items?.map((c) => (
        <p key={c.code ?? c.name} className="text-[15px] leading-[1.55]">
          <b>
            {c.name ?? c.code}: {c.score != null ? vn(c.score) : ""}
            {c.max ? `/${vn(c.max)}` : ""}
          </b>{" "}
          {c.comment}
        </p>
      ))}
      {f.text && <P>{f.text}</P>}
      {g?.graderType && <span className="text-sm text-ink-3">{g.graderType === "TEACHER" ? "Giáo viên chấm" : "AI chấm, điểm chỉ để tham khảo"}</span>}
    </>
  );
}

const PAGE = 20;
export function ExamReview({ id }: { id: string }) {
  const q = usePaper(id, true);
  const [f, setF] = useState("BAD");
  const [part, setPart] = useState("ALL");
  const [n, setN] = useState(PAGE);
  const p = q.data;
  const wrong = p?.slots.filter((s) => !subjective(s) && !right(s)) ?? [];
  const rows = (p?.slots ?? []).filter((s) => (f === "BAD" ? wrong.includes(s) : f === "OPEN" ? subjective(s) : true) && (part === "ALL" || String(s.section) === part));
  const show = rows.slice(0, n);
  // Bản chụp đề trong lượt thi không kèm lời giải, nên hỏi máy chủ cho các câu đang hiện
  const why = useQuery({
    queryKey: ["explain", id, show.map((s) => s.id).join()],
    queryFn: async () => Object.fromEntries(await Promise.all(show.filter((s) => !subjective(s)).map(async (s) => [s.id, await questionService.grade({ questionId: s.row.questionId, answerJson: s.row.answer?.answerJson ?? {} }).catch(() => null)] as const))),
    enabled: show.length > 0 && !!p && ["SUBMITTED", "GRADED"].includes(p.attempt.status.toUpperCase()) && (p.info?.showAnswersPolicy ?? "").toUpperCase() !== "NEVER",
    placeholderData: (v) => v,
    staleTime: Infinity,
  });
  if (q.isPending) return <SkeletonList rows={5} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài" />;
  const opens = p!.slots.filter(subjective).length;
  return (
    <GuestGate>
      <PageHead back={`/practice/attempts/${id}`} title={`Xem lại ${p!.info?.title ?? "bài thi"}`} />
      <div className="flex items-center flex-wrap justify-between gap-3">
        <Pills
          label="Lọc câu"
          value={f}
          onChange={(v) => {
            setF(v);
            setN(PAGE);
          }}
          items={[{ value: "BAD", label: `Câu sai ${wrong.length}` }, { value: "ALL", label: `Tất cả ${p!.slots.length}` }, ...(opens ? [{ value: "OPEN", label: `Nói và viết ${opens}` }] : [])]}
        />
        {p!.sections.length > 1 && <Select className="sm:w-56" label="Phần" hideLabel value={part} onChange={(e) => setPart(e.target.value)} options={[{ value: "ALL", label: "Mọi phần" }, ...p!.sections.map((s, i) => ({ value: String(i), label: s.title }))]} />}
      </div>
      {!rows.length && <Empty icon={Check} tone="ok" title={f === "BAD" ? "Không có câu sai nào" : "Không có câu nào"} />}
      {show.map((s) => {
        const r = why.data?.[s.id];
        const key = (s.row as { correctAnswerSnapshotJson?: Record<string, unknown> }).correctAnswerSnapshotJson ?? r?.correctAnswerJson;
        const mine = isAnswered(s.q, s.row.answer?.answerJson) ? answerText(s.q, s.row.answer?.answerJson) : "bỏ trống";
        return (
          <Card key={s.id} className="flex flex-col gap-3.5">
            {s.q.questionGroup?.title && <span className="text-sm text-ink-3">{s.q.questionGroup.title}</span>}
            <h2 className="text-[17px] font-semibold leading-[1.5] whitespace-pre-line">
              {s.no}. <Mixed>{s.q.prompt || "Nghe rồi chọn đáp án"}</Mixed>
            </h2>
            {subjective(s) ? (
              <OpenAnswer slot={s} id={id} />
            ) : (
              <>
                <div className="flex items-center flex-wrap gap-x-5 gap-y-2 text-base">
                  {!right(s) && (
                    <span className="flex items-center items-start gap-2 text-bad">
                      <X size={18} className="flex-none mt-0.75" aria-hidden />
                      Bạn chọn: {mine}
                    </span>
                  )}
                  {key && (
                    <span className="flex items-center items-start gap-2 text-ok">
                      <Check size={18} className="flex-none mt-0.75" aria-hidden />
                      Đáp án: {answerText(s.q, key)}
                    </span>
                  )}
                </div>
                {r?.explanation && <P className="text-base">{r.explanation}</P>}
                {!key && !why.isPending && <P>Đề này không mở đáp án sau khi nộp.</P>}
              </>
            )}
            <div>
              <Btn kind="txt" size={44} href={`/support/new?subject=${encodeURIComponent(`Báo lỗi câu ${s.no}, ${p!.info?.title ?? "đề thi"}`)}&ref=${s.row.questionId}`}>
                Báo lỗi câu
              </Btn>
            </div>
          </Card>
        );
      })}
      {n < rows.length && (
        <div className="flex items-center justify-center">
          <Btn kind="sec" onClick={() => setN(n + PAGE)}>
            Hiện thêm {Math.min(PAGE, rows.length - n)} câu
          </Btn>
        </div>
      )}
    </GuestGate>
  );
}
