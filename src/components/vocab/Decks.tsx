"use client";

import { Bar, Btn, Chip, Empty, ErrorState, Field, Pills, Skeleton } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link } from "@/i18n/routing";
import { TONE } from "@/components/kit";
import { cn } from "@/lib/utils";
import { deckCefrLevel, masteredPercent } from "@/lib/vocab";
import { vocabularyService } from "@/services/vocabulary.service";
import type { VocabDeck } from "@/types/vocabulary";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookA, Gamepad2, Search } from "lucide-react";
import { useState } from "react";
import { deckLook } from "./shared";

const TAKE = 24;
const FILTERS = ["ALL", "MINE", "TOEIC", "IELTS", "VSTEP", "HSK"] as const;
type F = (typeof FILTERS)[number];

export function DeckCard({ deck }: { deck: VocabDeck }) {
  const { icon: Icon, tone } = deckLook(deck);
  const pc = Math.round(masteredPercent(deck));
  const level = deckCefrLevel(deck) || deck.examType?.name;
  return (
    <Link href={`/vocabulary/${deck.slug}`} className="flex flex-col gap-3.5 p-4 pb-5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
      <span className={cn("flex items-center justify-center h-30 rounded-[16px]", TONE[tone])}>
        <Icon size={50} strokeWidth={1.4} aria-hidden />
      </span>
      <span className="flex items-center justify-between items-start gap-2">
        <span className="text-[17px] font-bold leading-[1.35]">{deck.title}</span>
        {level && <Chip tone="mute">{level}</Chip>}
      </span>
      <span className="text-sm text-ink-2">
        {deck.itemCount} từ{pc ? `, đã nhớ ${pc}%` : ""}
      </span>
      {pc > 0 && <Bar value={pc} tone={tone === "violet" || tone === "plum" || tone === "ok" || tone === "bad" ? tone : "brand"} label={`Đã nhớ ${deck.title}`} />}
    </Link>
  );
}

export const useDecks = (page: number, keyword: string, f: F = "ALL", take = TAKE) =>
  useQuery({
    queryKey: ["decks", page, keyword, f, take],
    queryFn: async () => {
      if (f === "ALL") return vocabularyService.paginationDecks(page * take, take, keyword ? { keyword } : {});
      // Máy chủ chỉ lọc theo từ khóa, nên lọc kỳ thi và “Đang học” ở đây
      const r = await vocabularyService.paginationDecks(0, 100, { keyword: keyword || (f === "MINE" ? undefined : f) });
      const data = r.data.filter((d) =>
        f === "MINE"
          ? !!d.progress && d.progress.newCount < d.progress.total
          : `${d.title} ${d.slug} ${d.examType?.code ?? ""} ${d.examType?.name ?? ""}`.toUpperCase().includes(f),
      );
      return { data, total: data.length };
    },
    placeholderData: keepPreviousData,
  });

export function DecksView() {
  const [kw, setKw] = useState("");
  const [f, setF] = useState<F>("ALL");
  const [page, setPage] = useState(0);
  const keyword = useDebounced(kw.trim());
  const q = useDecks(page, keyword, f);
  return (
    <>
      <PageHead
        back="/practice"
        title="Từ vựng"
        desc={q.data && !keyword && f === "ALL" ? `${q.data.total} bộ thẻ theo chủ đề và kỳ thi.` : "Bộ thẻ theo chủ đề và kỳ thi."}
        actions={
          <>
            <Btn kind="sec" icon={BookA} href="/vocabulary/dictionary">
              Từ điển
            </Btn>
            <Btn kind="sec" icon={Gamepad2} href="/vocabulary/games">
              Trò chơi
            </Btn>
          </>
        }
      />
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm bộ thẻ" value={kw} onChange={(e) => { setKw(e.target.value); setPage(0); }} wrapClassName="lg:flex-1" />
        <Pills<F>
          value={f}
          onChange={(v) => {
            setF(v);
            setPage(0);
          }}
          items={FILTERS.map((v) => ({ value: v, label: v === "ALL" ? "Tất cả" : v === "MINE" ? "Đang học" : v }))}
        />
      </div>
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-56 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty
          icon={Search}
          title={f === "MINE" && !keyword ? "Bạn chưa học bộ thẻ nào" : "Không có bộ thẻ nào khớp"}
          action={
            <Btn kind="sec" onClick={() => { setKw(""); setF("ALL"); }}>
              {f === "MINE" ? "Xem tất cả bộ thẻ" : "Xóa bộ lọc"}
            </Btn>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5">
            {q.data.data.map((d) => (
              <DeckCard key={d.id} deck={d} />
            ))}
          </div>
          {f === "ALL" && <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="bộ thẻ" />}
        </>
      )}
    </>
  );
}
