"use client";

import { Btn, Card, ErrorState, H2, Loading, Mixed, P, SkeletonList, Table, useMounted } from "@/components/kit";
import { QuizReview, QuizRun, type QuizRes } from "@/components/practice/QuizRun";
import { MiniQuiz } from "@/components/public/MiniQuiz";
import type { GrammarTopic } from "@/types/grammar";
import { PageHead, TwoCol } from "@/components/shell";
import { buildGrammarQuiz, examplesOf } from "@/lib/grammarQuiz";
import { plain, topicAnswer } from "@/lib/grammar-text";
import { hasHan } from "@/lib/lang";
import { grammarService } from "@/services/grammar.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Volume2, X } from "lucide-react";
import { speak } from "@/lib/speech";
import { useMemo, useState } from "react";
import { useGrammarTopics } from "./Topics";

const useTopic = (slug: string) => useQuery({ queryKey: ["grammar-topic", slug], queryFn: () => grammarService.getTopicBySlug(slug) });
const Text = ({ children, className }: { children?: string | null; className?: string }) =>
  children ? (
    <P className={className}>
      <span className="whitespace-pre-line">
        <Mixed>{plain(children)}</Mixed>
      </span>
    </P>
  ) : null;

/** Ba câu làm ngay trong bài. Câu hỏi xáo ngẫu nhiên nên chỉ dựng ở trình duyệt. */
function TryNow({ topic }: { topic: GrammarTopic }) {
  const mounted = useMounted();
  const qs = useMemo(
    () => (mounted ? buildGrammarQuiz(topic.structures ?? [], [], 3).map((x) => ({ id: x.id, title: x.title ?? "Chọn câu trả lời", question: x.question, options: x.options, correct: x.correct ?? "", explain: x.explain ?? "" })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mounted, topic.id],
  );
  return <MiniQuiz questions={qs} nextHref={`/grammar/${topic.slug}/quiz`} nextLabel="Làm cả bài tập" />;
}

export function GrammarTopicView({ id: slug }: { id: string }) {
  const q = useTopic(slug);
  if (q.isPending)
    return (
      <>
        <PageHead back="/ngu-phap" title="Ngữ pháp" />
        <SkeletonList rows={5} />
      </>
    );
  if (!q.data)
    return (
      <>
        <PageHead back="/ngu-phap" title="Ngữ pháp" />
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài ngữ pháp" />
      </>
    );
  const t = q.data;
  const st = t.structures ?? [];
  const words = st.map((s) => `${s.usageContent} ${s.commonMistakes} ${examplesOf(s).map((e) => e.sentence)}`).join(" ").split(/\s+/).length;
  const quizable = st.some((s) => examplesOf(s).length);
  return (
    <>
      <PageHead
        back="/ngu-phap"
        title={t.title}
        desc={`${t.cefrLevel ? `${t.cefrLevel}, đọc` : "Đọc"} ${Math.max(1, Math.round(words / 130))} phút`}
        actions={quizable && <Btn href={`/grammar/${slug}/quiz`}>Làm bài tập</Btn>}
      />
      <TwoCol
        side={
          st.length > 1 && (
            <Card className="flex flex-col gap-1">
              <H2>Trong bài này</H2>
              {st.map((s) => (
                <a key={s.id} href={`#s-${s.id}`} className="flex items-center min-h-11 text-[15px] text-ink-2 no-underline hover:text-violet">
                  {s.title}
                </a>
              ))}
            </Card>
          )
        }
      >
        {(t.description || st.length > 0) && (
          <Card>
            <Text className="text-[17px] text-ink">{topicAnswer(t)}</Text>
          </Card>
        )}
        {!st.length && (
          <Card>
            <P>Bài này đang được soạn thêm nội dung.</P>
          </Card>
        )}
        {st.map((s) => {
          const good = examplesOf(s).filter((e) => !e.isNegativeExample);
          const bad = examplesOf(s).filter((e) => e.isNegativeExample);
          return (
            <Card key={s.id} className="flex flex-col gap-5 sm:p-7">
              <div id={`s-${s.id}`} className="flex flex-col gap-2 scroll-mt-24">
                <H2>{s.title}</H2>
                <Text className="text-[17px] text-ink">{s.meaningVi}</Text>
              </div>
              {s.formula && (
                <p className="flex items-center flex-wrap gap-2 p-4 sm:p-5 rounded-[16px] bg-violet-soft text-violet text-lg sm:text-xl font-bold">
                  <Mixed>{plain(s.formula)}</Mixed>
                </p>
              )}
              <Text className="text-base">{s.usageContent}</Text>
              {good.length > 0 && (
                <Table
                  minWidth={460}
                  columns={[{ label: "Ví dụ", width: 48 }, { label: "Nghĩa", width: 40 }, { label: <span className="sr-only">Nghe</span>, width: 12, align: "right" }]}
                  rows={good.map((e) => [
                    <Mixed key="e">{e.sentence}</Mixed>,
                    e.translation,
                    <button key="s" type="button" aria-label={`Nghe: ${e.sentence}`} onClick={() => speak(e.sentence, hasHan(e.sentence) ? "zh-Hans" : "en")} className="flex items-center justify-center size-11 flex-none rounded-[12px] bg-transparent text-ink-2 hover:bg-ground">
                      <Volume2 size={20} aria-hidden />
                    </button>,
                  ])}
                />
              )}
              {(s.commonMistakes || bad.length > 0) && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-[17px] font-bold">Lỗi người Việt hay gặp</h3>
                  {bad.map((e, i) => (
                    <div key={i} className="flex flex-col gap-1.5">
                      <p className="flex items-center items-start gap-2.5 p-3.5 rounded-[14px] bg-bad-soft text-bad text-base">
                        <X size={20} aria-hidden />
                        <Mixed>{e.sentence}</Mixed>
                      </p>
                      {e.explanation && (
                        <p className="flex items-center items-start gap-2.5 p-3.5 rounded-[14px] bg-ok-soft text-ok text-base">
                          <Check size={20} aria-hidden />
                          <Mixed>{e.explanation}</Mixed>
                        </p>
                      )}
                    </div>
                  ))}
                  <Text className="text-base">{s.commonMistakes}</Text>
                </div>
              )}
            </Card>
          );
        })}
        {quizable && <TryNow topic={t} />}
        {quizable && (
          <div>
            <Btn size={56} href={`/grammar/${slug}/quiz`}>
              Làm bài tập
            </Btn>
          </div>
        )}
      </TwoCol>
    </>
  );
}

export function GrammarQuiz({ id: slug }: { id: string }) {
  const q = useTopic(slug);
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const pool = useQuery({ queryKey: ["grammar-pool"], queryFn: async () => (await grammarService.paginationStructures(0, 40)).data, staleTime: 6e5 });
  const topics = useGrammarTopics();
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<QuizRes[] | null>(null);
  const ready = q.data && !pool.isPending;
  const questions = useMemo(
    () => (ready ? buildGrammarQuiz(q.data.structures ?? [], pool.data ?? []) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, round],
  );
  if (q.isError)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </div>
    );
  if (!ready) return <Loading className="min-h-dvh bg-ground" />;
  if (!questions.length)
    return (
      <div className="flex flex-col justify-center items-center text-center gap-4 min-h-dvh bg-ground p-6">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold">Bài này chưa có câu luyện tập</h1>
        <Btn href={`/ngu-phap/${slug}`}>Về bài học</Btn>
      </div>
    );
  if (res) {
    const list = topics.data ?? [];
    const at = list.findIndex((t) => t.slug === slug);
    const next = list[at + 1];
    return (
      <main className="flex flex-col gap-6 min-h-dvh bg-ground text-ink p-5 sm:p-8">
        <div className="flex flex-col gap-6 w-full mx-auto max-w-[900px]">
          <PageHead
            back={`/ngu-phap/${slug}`}
            title={`${res.filter((r) => r.ok).length} trên ${res.length} câu đúng`}
            desc={q.data.title}
            actions={
              <>
                <Btn
                  kind="sec"
                  onClick={() => {
                    setRound(round + 1);
                    setRes(null);
                  }}
                >
                  Làm lại
                </Btn>
                <Btn href={next ? `/ngu-phap/${next.slug}` : "/ngu-phap"}>{next ? "Chủ đề tiếp theo" : "Về Ngữ pháp"}</Btn>
              </>
            }
          />
          <QuizReview results={res} />
        </div>
      </main>
    );
  }
  return (
    <QuizRun
      key={round}
      questions={questions}
      exit={`/ngu-phap/${slug}`}
      tone="violet"
      onDone={(r) => {
        setRes(r);
        if (!authed) return;
        // Mỗi cấu trúc ghi một lần: có câu sai thì tính là chưa vững
        const by = new Map<string, boolean>();
        r.forEach((x) => {
          const sid = (x.q as (typeof questions)[number]).structureId;
          by.set(sid, (by.get(sid) ?? true) && x.ok);
        });
        void Promise.allSettled([...by].map(([sid, ok]) => grammarService.updateMastery(sid, ok))).then(() => qc.invalidateQueries({ queryKey: ["review"] }));
      }}
    />
  );
}
