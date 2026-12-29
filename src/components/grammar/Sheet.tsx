"use client";

import { Btn, Card, ErrorState, Mixed, Pills, SkeletonList, Table } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { examplesOf } from "@/lib/grammarQuiz";
import { grammarService } from "@/services/grammar.service";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useMemo, useState } from "react";

export function GrammarSheet() {
  const q = useQuery({ queryKey: ["grammar-sheet"], queryFn: async () => (await grammarService.paginationStructures(0, 300)).data });
  const [topic, setTopic] = useState("ALL");
  const topics = useMemo(() => [...new Map((q.data ?? []).flatMap((s) => (s.grammarTopic ? [[s.grammarTopic.id, s.grammarTopic.title] as const] : [])))], [q.data]);
  const rows = (q.data ?? []).filter((s) => topic === "ALL" || s.grammarTopicId === topic);
  return (
    <>
      <PageHead
        back="/ngu-phap"
        title="Bảng tóm tắt ngữ pháp"
        actions={
          <Btn kind="sec" icon={Printer} onClick={() => window.print()} className="print:hidden">
            In hoặc lưu PDF
          </Btn>
        }
      />
      {topics.length > 1 && <Pills className="print:hidden" label="Chủ đề" value={topic} onChange={setTopic} items={[{ value: "ALL", label: "Tất cả" }, ...topics.map(([value, label]) => ({ value, label }))]} />}
      {q.isPending ? (
        <SkeletonList rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Card className="p-3 sm:p-3 print:border-0 print:p-0">
          <Table
            minWidth={720}
            columns={[{ label: "Cấu trúc", width: 22 }, { label: "Công thức", width: 28 }, { label: "Dùng khi", width: 24 }, { label: "Ví dụ", width: 26 }]}
            rows={rows.map((s) => [<b key="t">{s.title}</b>, <Mixed key="f">{s.formula}</Mixed>, s.meaningVi, <Mixed key="e">{examplesOf(s).find((e) => !e.isNegativeExample)?.sentence ?? ""}</Mixed>])}
          />
        </Card>
      )}
    </>
  );
}
