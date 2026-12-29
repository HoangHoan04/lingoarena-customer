"use client";

import { Buddy } from "@/components/cast/Buddy";
import { Btn, Card, Empty, ErrorState, H1, H2, KV, Mixed, P, SkeletonList } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { hasHan } from "@/lib/lang";
import { learnApi } from "@/services/v2";
import { useQuery } from "@tanstack/react-query";
import { Lightbulb } from "lucide-react";
import { TipBlocks, TipWords } from "./Tips";

export function TipsView({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["tips", id], queryFn: () => learnApi.tips(id) });
  const unit = useQuery({ queryKey: ["unit", id], queryFn: () => learnApi.unit(id) });
  const zh = !!q.data?.words.some((w) => hasHan(w.text));
  const lesson = unit.data?.lessons.find((l) => l.status === "CURRENT") ?? unit.data?.lessons.find((l) => l.status === "COMPLETED");
  return (
    <>
      <div className="relative">
        <PageHead back="/learn" over={q.data && <Mixed>{q.data.title}</Mixed>} title="Mẹo của đơn vị" />
        <Buddy who="mai" bust mood="chao" size={80} className="absolute right-0 bottom-0" />
      </div>
      {q.isPending && <SkeletonList rows={3} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.data && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <Card className="sm:p-8">
            {q.data.blocks.length ? (
              <TipBlocks blocks={q.data.blocks} />
            ) : (
              <Empty icon={Lightbulb} title="Đơn vị này chưa có mẹo">
                Mẹo đang được biên soạn. Bạn vào học bài trước nhé.
              </Empty>
            )}
          </Card>
          <aside className="flex flex-col gap-4">
            {q.data.words.length > 0 && (
              <Card className="flex flex-col gap-3">
                <H2 className="text-lg">{zh ? "Chữ trong đơn vị" : "Từ trong đơn vị"}</H2>
                <TipWords words={q.data.words} />
              </Card>
            )}
            {lesson && (
              <Btn block kind={zh ? "plum" : "pri"} href={lesson.type === "TEST" ? `/learn/units/${id}/test` : `/learn/lesson/${lesson.id}`}>
                Vào bài học
              </Btn>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export function UnitTestView({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["unit", id], queryFn: () => learnApi.unit(id) });
  if (q.isPending) return <SkeletonList rows={3} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const u = q.data;
  const zh = hasHan(u.title) || u.lessons.some((l) => l.type === "TONE" || l.type === "WRITING_HANZI");
  return (
    <div className="flex items-center justify-center sm:py-8">
      <Card className="flex flex-col items-center gap-5 text-center w-full max-w-140 rounded-[28px] sm:p-10">
        <Buddy who="khoa" mood="covu" size={112} />
        <H1>Kiểm tra đơn vị {u.order}</H1>
        <P className="text-base">
          {u.test.questionCount} câu trộn mọi kỹ năng của “<Mixed>{u.title}</Mixed>”. Đạt {u.test.passPercent}% để sang đơn vị sau.
        </P>
        <div className="w-full text-left">
          <KV
            rows={[
              ["Thời gian", "Không đếm giờ"],
              ["Phần thưởng", `${u.test.xp} XP${u.test.gems ? `, ${u.test.gems} đá quý` : ""}`],
              ["Lần trước", u.lastTest ? `${Math.round(u.lastTest.accuracy)}%, ${u.lastTest.passed ? "đã đạt" : "chưa đạt"}` : "Chưa làm"],
            ]}
          />
        </div>
        <div className="flex items-center flex-wrap justify-center gap-2.5">
          <Btn kind={zh ? "plum" : "pri"} href={`/learn/units/${id}/run`}>
            Bắt đầu
          </Btn>
          <Btn kind="sec" href="/review">
            Ôn trước đã
          </Btn>
        </div>
      </Card>
    </div>
  );
}
