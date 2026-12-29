"use client";

import { Btn, Card, Chip, Empty, ErrorState, Field, H2, Pills, SkeletonList } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link } from "@/i18n/routing";
import { groupGrammarTopics } from "@/lib/skill-mappers";
import { grammarService } from "@/services/grammar.service";
import type { GrammarTopic } from "@/types/grammar";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, SearchX, Table2 } from "lucide-react";
import { useMemo, useState } from "react";

const LEVELS = ["ALL", "A1", "A2", "B1", "B2", "C1", "HSK"];

export const useGrammarTopics = (keyword = "", level = "ALL") =>
  useQuery({
    queryKey: ["grammar-topics", keyword, level],
    queryFn: async () => (await grammarService.paginationTopics(0, 200, { keyword: keyword || undefined, cefrLevel: level === "ALL" ? undefined : level })).data,
    placeholderData: keepPreviousData,
  });

export function GrammarTopics() {
  const [kw, setKw] = useState("");
  const [level, setLevel] = useState("ALL");
  const q = useGrammarTopics(useDebounced(kw.trim()), level);
  const groups = useMemo(() => {
    const all = q.data ?? [];
    const parents = new Set(all.map((t) => t.parentId).filter(Boolean));
    // Chủ đề cha chỉ làm tiêu đề nhóm
    return groupGrammarTopics(all.filter((t) => !parents.has(t.id)));
  }, [q.data]);
  return (
    <>
      <PageHead
        back="/practice"
        title="Ngữ pháp"
        desc="Lý thuyết ngắn, có so sánh với tiếng Việt."
        actions={
          <Btn kind="sec" icon={Table2} href="/grammar/sheet">
            Bảng tóm tắt
          </Btn>
        }
      />
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm chủ đề ngữ pháp" value={kw} onChange={(e) => setKw(e.target.value)} wrapClassName="lg:flex-1" />
        <Pills value={level} onChange={setLevel} label="Trình độ" items={LEVELS.map((v) => ({ value: v, label: v === "ALL" ? "Tất cả" : v }))} />
      </div>
      {q.isPending ? (
        <SkeletonList rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !groups.length ? (
        <Empty
          icon={SearchX}
          tone="violet"
          title="Không có chủ đề nào khớp"
          action={
            <Btn kind="sec" onClick={() => { setKw(""); setLevel("ALL"); }}>
              Xóa bộ lọc
            </Btn>
          }
        />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4.5 items-start">
          {groups.map((g) => (
            <Card key={g.id} className="flex flex-col gap-1.5">
              <H2 className="text-[19px]">{g.title}</H2>
              {g.topics.map((t: GrammarTopic) => (
                <Link key={t.id} href={`/ngu-phap/${t.slug}`} className="flex items-center gap-3.5 min-h-14 py-2 border-b border-line-2 last:border-b-0 no-underline text-ink hover:text-violet">
                  <span className="min-w-0 flex-1 text-base font-medium">{t.title}</span>
                  {t.cefrLevel && <Chip tone="mute">{t.cefrLevel}</Chip>}
                </Link>
              ))}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
