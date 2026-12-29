"use client";

import { Btn, Card, Chip, Empty, ErrorState, Field, Mixed, Pills, SkeletonList, isNotReady } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link } from "@/i18n/routing";
import { hasHan } from "@/lib/lang";
import { dictApi } from "@/services/v2";
import { wordHref } from "@/lib/word-slug";
import { vocabularyService } from "@/services/vocabulary.service";
import type { DictHit } from "@/types/v2";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, SearchX } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatIpa, posVi } from "./shared";

const KEY = "la-dict-recent";
const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};
const TAKE = 30;
const LEVELS = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"];

type Row = { /** Có trong từ điển chính, nên có trang riêng. */ inBook?: boolean; id: string; text: string; sub: string; meaning: string; level?: string | null };

/** Tra bằng từ điển 2.0; máy chủ chưa có thì dùng danh sách từ của 1.0. */
async function search(q: string): Promise<Row[]> {
  try {
    const hits = await dictApi.search(q);
    return hits.map((h: DictHit) => ({ inBook: h.source === "vocabulary" && h.language === "en", id: h.id, text: h.text, sub: h.reading ?? "", meaning: h.meaningVi, level: h.level }));
  } catch (e) {
    if (!isNotReady(e)) throw e;
    const r = await vocabularyService.paginationWords(0, 20, { keyword: q });
    return r.data.map((w) => ({ inBook: true, id: w.id, text: w.headword, sub: posVi(w.partOfSpeech), meaning: w.meaningVi, level: w.cefrLevel }));
  }
}

const RowLink = ({ r, onOpen }: { r: Row; onOpen?: () => void }) => (
  <Link href={wordHref({ id: r.id, headword: r.inBook ? r.text : null })} onClick={onOpen} className="flex items-center justify-between gap-3 py-4 border-b border-line-2 last:border-b-0 no-underline text-ink">
    <span className="flex flex-col gap-1 min-w-0">
      <span className="text-lg font-bold break-words">
        <Mixed>{r.text}</Mixed>
      </span>
      {r.sub && <span className="text-sm text-ink-3">{r.sub}</span>}
    </span>
    <span className="flex items-center justify-end gap-2.5 min-w-0">
      <span className="text-[15px] text-ink-2 text-right">{r.meaning}</span>
      {r.level && <Chip tone="mute" className="hidden sm:inline-flex">{r.level}</Chip>}
    </span>
  </Link>
);

export function DictionaryView() {
  const [kw, setKw] = useState(useSearchParams().get("q") ?? "");
  const q = useDebounced(kw.trim(), 350);
  const [recent, setRecent] = useState<string[]>([]);
  const [level, setLevel] = useState("ALL");
  const [page, setPage] = useState(0);
  useEffect(() => setRecent(readRecent()), []);
  const remember = (w: string) => {
    const next = [w, ...readRecent().filter((x) => x !== w)].slice(0, 8);
    localStorage.setItem(KEY, JSON.stringify(next));
    setRecent(next);
  };
  const res = useQuery({ queryKey: ["dict", q], queryFn: () => search(q), enabled: !!q, placeholderData: keepPreviousData });
  const all = useQuery({
    queryKey: ["words", level, page],
    queryFn: () => vocabularyService.paginationWords(page * TAKE, TAKE, level === "ALL" ? {} : { cefrLevel: level }),
    enabled: !q,
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHead back="/vocabulary" title="Từ điển" />
      <form
        className="flex flex-col sm:flex sm:flex-row sm:items-center gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (kw.trim()) remember(kw.trim());
        }}
      >
        <Field label="Tra từ" hideLabel icon={Search} type="search" placeholder="Tiếng Anh, tiếng Việt, pinyin hoặc chữ Hán" autoComplete="off" value={kw} onChange={(e) => setKw(e.target.value)} className="h-14" wrapClassName="sm:flex-1" />
        <Btn type="submit" size={56}>
          Tra
        </Btn>
      </form>
      {recent.length > 0 && (
        <div className="flex items-center flex-wrap gap-2 items-center">
          <span className="text-sm text-ink-3 pr-1">Tra gần đây</span>
          {recent.map((x) => (
            <button key={x} type="button" onClick={() => setKw(x)} className="flex items-center h-11 px-3.5 rounded-full bg-surface border border-line text-ink text-sm font-semibold hover:bg-ground">
              <Mixed>{x}</Mixed>
            </button>
          ))}
        </div>
      )}
      {q ? (
        res.isPending ? (
          <SkeletonList rows={4} />
        ) : res.isError ? (
          <ErrorState error={res.error} onRetry={() => res.refetch()} />
        ) : !res.data.length ? (
          <Empty
            icon={SearchX}
            title={`Chưa có “${q}” trong từ điển`}
            action={
              <>
                <Btn href={`/translate?q=${encodeURIComponent(q)}`}>Dịch bằng AI</Btn>
                {hasHan(q) && (
                  <Btn kind="sec" href={`/chinese/hanzi?char=${encodeURIComponent([...q][0])}`}>
                    Xem chữ Hán
                  </Btn>
                )}
              </>
            }
          >
            Kiểm tra lại chính tả, hoặc thử nghĩa tiếng Việt.
          </Empty>
        ) : (
          <Card className="py-2 sm:py-2">
            {res.data.map((r) => (
              <RowLink key={r.id} r={r} onOpen={() => remember(r.text)} />
            ))}
          </Card>
        )
      ) : (
        <>
          <Pills
            label="Trình độ"
            value={level}
            onChange={(v) => {
              setLevel(v);
              setPage(0);
            }}
            items={LEVELS.map((v) => ({ value: v, label: v === "ALL" ? "Mọi trình độ" : v }))}
          />
          {all.isPending ? (
            <SkeletonList rows={5} />
          ) : all.isError ? (
            <ErrorState error={all.error} onRetry={() => all.refetch()} />
          ) : !all.data.data.length ? (
            <Empty icon={SearchX} title="Chưa có từ nào ở trình độ này" />
          ) : (
            <>
              <Card className="py-2 sm:py-2">
                {all.data.data.map((w) => (
                  <RowLink key={w.id} r={{ inBook: true, id: w.id, text: w.headword, sub: [formatIpa(w), posVi(w.partOfSpeech)].filter(Boolean).join(", "), meaning: w.meaningVi, level: w.cefrLevel }} />
                ))}
              </Card>
              <Pager page={page} take={TAKE} total={all.data.total} onPage={setPage} noun="từ" />
            </>
          )}
        </>
      )}
    </>
  );
}
