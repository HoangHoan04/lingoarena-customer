"use client";

import { Bar, Btn, Card, ErrorState, H2, IconBtn, ListRow, Mixed, Pills, SkeletonList, Table } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { useSaveWord } from "@/hooks/useSaveWord";
import { Link } from "@/i18n/routing";
import { deckCefrLevel } from "@/lib/vocab";
import { wordHref } from "@/lib/word-slug";
import { vocabularyService } from "@/services/vocabulary.service";
import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck, BookmarkPlus, ChevronRight, Gamepad2, Layers, ListChecks, Mic, Repeat2, TextCursorInput, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { HearBtn, formatIpa, posVi } from "./shared";
import type { Tone } from "@/components/kit";
import type { StudyMode } from "./Study";

const go = <ChevronRight size={20} aria-hidden />;
const MODES: [StudyMode, LucideIcon, string, string, Tone][] = [
  ["flashcard", Layers, "Lật thẻ", "Nhìn từ, nhớ nghĩa", "brand"],
  ["quiz", ListChecks, "Trắc nghiệm", "Chọn nghĩa đúng", "violet"],
  ["fill", TextCursorInput, "Điền từ", "Gõ từ vào câu", "ok"],
  ["reverse", Repeat2, "Nghĩa sang từ", "Trắc nghiệm đảo", "amber"],
  ["shadowing", Mic, "Nói theo", "Nghe rồi lặp lại", "bad"],
];

export const useDeck = (slug: string) => useQuery({ queryKey: ["deck", slug], queryFn: () => vocabularyService.getDeckBySlug(slug) });

export function DeckView({ id: slug }: { id: string }) {
  const q = useDeck(slug);
  const { save, saved } = useSaveWord();
  const [n, setN] = useState(20);
  const [topic, setTopic] = useState("ALL");
  const words = useMemo(() => q.data?.words ?? [], [q.data]);
  const topics = useMemo(() => {
    const m = new Map<string, string>();
    words.forEach((w) => w.topics?.forEach((t) => m.set(t.id, t.name)));
    return [...m];
  }, [words]);
  if (q.isPending)
    return (
      <>
        <PageHead back="/vocabulary" title="Bộ thẻ" />
        <SkeletonList rows={6} />
      </>
    );
  if (!q.data)
    return (
      <>
        <PageHead back="/vocabulary" title="Bộ thẻ" />
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bộ thẻ" />
      </>
    );
  const d = q.data;
  const list = topic === "ALL" ? words : words.filter((w) => w.topics?.some((t) => t.id === topic));
  const total = d.progress?.total || d.itemCount;
  const known = d.progress?.masteredCount ?? 0;
  const learning = Math.max(0, total - known - (d.progress?.newCount ?? total));
  const pc = total ? Math.round((known / total) * 100) : 0;
  const href = (m: StudyMode) => `/vocabulary/${slug}/study?mode=${m}${topic === "ALL" ? "" : `&topic=${topic}`}`;
  return (
    <>
      <PageHead
        back="/vocabulary"
        title={d.title}
        desc={d.description || `${d.itemCount} từ${deckCefrLevel(d) ? ` trình độ ${deckCefrLevel(d)}` : ""}.`}
        actions={list.length > 0 && <Btn href={href("flashcard")}>Học {Math.min(20, list.length)} từ</Btn>}
      />
      <TwoCol
        side={
          <>
            <Card className="flex flex-col gap-3.5">
              <H2>Tiến độ</H2>
              <div className="flex items-center justify-between text-[15px]">
                <span>
                  Đã nhớ {known} trên {total}
                </span>
                <b>{pc}%</b>
              </div>
              <Bar value={pc} h={10} label="Đã nhớ" />
              {learning > 0 && <span className="text-sm text-ink-2">{learning} từ đang học hoặc đến hạn ôn.</span>}
            </Card>
            <Card className="flex flex-col gap-1">
              <H2>Cách học</H2>
              {MODES.map(([m, i, t, desc, tone]) => (
                <ListRow key={m} icon={i} tone={tone} title={t} desc={desc} right={go} href={href(m)} />
              ))}
              <ListRow icon={Gamepad2} tone="plum" title="Chơi với bộ này" desc="19 trò" right={go} href={`/vocabulary/games?deck=${slug}`} />
            </Card>
          </>
        }
      >
        <Card className="flex flex-col gap-3.5">
          <H2>Danh sách từ</H2>
          {topics.length > 1 && (
            <Pills
              label="Chủ đề"
              value={topic}
              onChange={(v) => {
                setTopic(v);
                setN(20);
              }}
              items={[{ value: "ALL", label: "Tất cả" }, ...topics.map(([value, label]) => ({ value, label }))]}
            />
          )}
          {list.length ? (
            <Table
              minWidth={560}
              columns={[{ label: "Từ", width: 30 }, { label: "Phiên âm", width: 26 }, { label: "Nghĩa", width: 28 }, { label: <span className="sr-only">Nghe và lưu</span>, width: 16, align: "right" }]}
              rows={list.slice(0, n).map((w) => {
                const on = saved.includes(w.headword);
                return [
                  <span key="w">
                    <Link href={wordHref(w)} className="no-underline text-ink font-semibold hover:underline">
                      <Mixed>{w.headword}</Mixed>
                    </Link>{" "}
                    <span className="font-normal text-ink-3 text-[13px]">{posVi(w.partOfSpeech)}</span>
                  </span>,
                  formatIpa(w),
                  w.meaningVi,
                  <span key="a" className="flex items-center justify-end">
                    <HearBtn word={w} />
                    <IconBtn
                      icon={on ? BookmarkCheck : BookmarkPlus}
                      label={on ? `Đã lưu ${w.headword}` : `Lưu ${w.headword}`}
                      disabled={on}
                      className={on ? "text-ok" : undefined}
                      onClick={() => void save({ id: w.id, text: w.headword, meaningVi: w.meaningVi })}
                    />
                  </span>,
                ];
              })}
            />
          ) : (
            <p className="text-[15px] text-ink-2">Bộ thẻ này chưa có từ nào.</p>
          )}
          {list.length > n && (
            <div>
              <Btn kind="sec" size={44} onClick={() => setN(n + 50)}>
                Xem thêm {Math.min(50, list.length - n)} từ
              </Btn>
            </div>
          )}
        </Card>
      </TwoCol>
    </>
  );
}
