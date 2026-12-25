"use client";

import { Btn, Empty, errorMessage, Field, IconTile, Loading, Modal, type Tone } from "@/components/kit";
import { useDebounced } from "@/hooks/useDebounced";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { appApi } from "@/services/v2";
import type { SearchGroups } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronRight, FileText, GraduationCap, Languages, Layers, PenLine, Route, Search, SearchX, Compass, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { create } from "zustand";

export const useSearchDialog = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

const GROUPS: [keyof SearchGroups, string, LucideIcon, Tone][] = [
  ["units", "Đơn vị", Route, "brand"],
  ["lessons", "Bài học", Route, "brand"],
  ["words", "Từ vựng", BookOpen, "violet"],
  ["decks", "Bộ thẻ", Layers, "ok"],
  ["grammar", "Ngữ pháp", PenLine, "brand"],
  ["stories", "Truyện", FileText, "amber"],
  ["exams", "Đề thi", GraduationCap, "brand"],
  ["pages", "Trang", Compass, "violet"],
];

const PAGES = [
  { id: "p1", title: "Từ điển", subtitle: "Tra tiếng Anh, tiếng Việt, pinyin, chữ Hán", href: "/vocabulary/dictionary" },
  { id: "p2", title: "Ôn thẻ đến hạn", subtitle: "Lịch ôn hôm nay", href: "/review" },
  { id: "p3", title: "Luyện thi", subtitle: "TOEIC, IELTS, VSTEP, Aptis, HSK", href: "/exams" },
  { id: "p4", title: "Trò chơi từ vựng", subtitle: "19 trò chơi ngắn", href: "/vocabulary/games" },
  { id: "p5", title: "Dịch", subtitle: "Dịch câu, đoạn văn", href: "/translate" },
];
const zh = /[\u3400-\u9fff]/;

/** Ô tìm và danh sách kết quả: mũi tên để chọn, Enter để mở. Dùng ở hộp tìm nhanh và trang /search. */
export function SearchBox({ initial = "", onPick, onChange }: { initial?: string; onPick?: () => void; onChange?: (q: string) => void }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const term = useDebounced(q.trim(), 250);
  const res = useQuery({ queryKey: ["search", term], queryFn: () => appApi.search(term), enabled: term.length > 0, retry: false, staleTime: 60_000 });
  const groups = term
    ? GROUPS.map(([k, label, icon, tone]) => ({ label, icon, tone, rows: res.data?.[k] ?? [] })).filter((g) => g.rows.length)
    : [{ label: "Đi nhanh", icon: Compass, tone: "brand" as Tone, rows: PAGES }];
  const flat = groups.flatMap((g) => g.rows);
  const dict = `/vocabulary/dictionary?q=${encodeURIComponent(term)}`;
  const go = (href: string) => {
    onPick?.();
    router.push(href);
  };
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [at]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setAt((x) => (x + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (flat[at]) go(flat[at].href);
      else if (term) go(dict);
    }
  };
  return (
    <>
      <Field
        label="Tìm bài học, từ, đề thi hoặc trang"
        hideLabel
        icon={Search}
        role="combobox"
        aria-expanded={flat.length > 0}
        aria-controls="ket-qua-tim"
        aria-activedescendant={flat[at] ? `tim-${at}` : undefined}
        placeholder="Tìm bài học, từ, đề thi hoặc trang"
        value={q}
        onKeyDown={onKey}
        onChange={(e) => {
          setQ(e.target.value);
          setAt(0);
          onChange?.(e.target.value.trim());
        }}
        className="h-14"
        autoFocus
      />
      {term && res.isLoading ? (
        <Loading label="Đang tìm" />
      ) : res.isError && term ? (
        <p role="alert" className="text-[15px] text-ink-2">
          {errorMessage(res.error)}
        </p>
      ) : groups.length === 0 ? (
        <Empty icon={SearchX} title={`Không thấy “${term}”`} className="py-6" action={<Btn onClick={() => go(dict)}>Tra “{term}” trong từ điển</Btn>}>
          Thử gõ ngắn hơn, hoặc tra từ này trong từ điển.
        </Empty>
      ) : (
        <div ref={list} id="ket-qua-tim" role="listbox" aria-label="Kết quả tìm" className="flex flex-col gap-1">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label} className="flex flex-col">
              <span aria-hidden className="text-sm font-semibold text-ink-3 pt-2 pb-1">
                {g.label}
              </span>
              {g.rows.map((r) => {
                const me = flat.indexOf(r);
                const han = zh.test(r.title);
                return (
                  <button
                    key={r.id + r.href}
                    id={`tim-${me}`}
                    type="button"
                    role="option"
                    aria-selected={me === at}
                    tabIndex={-1}
                    onMouseMove={() => at !== me && setAt(me)}
                    onClick={() => go(r.href)}
                    className={cn("flex items-center gap-3.5 min-h-15 px-2.5 rounded-[14px] text-left text-ink", me === at && "bg-brand-soft")}
                  >
                    <IconTile icon={han ? Languages : g.icon} tone={han ? "plum" : g.tone} />
                    <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className={cn("text-[15px] font-semibold", han && "font-hanzi")}>{r.title}</span>
                      {r.subtitle && <span className="text-[13px] text-ink-3">{r.subtitle}</span>}
                    </span>
                    <ChevronRight size={18} className="text-ink-3" aria-hidden />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      <p className="text-sm text-ink-2 max-sm:hidden">
        Phím mũi tên để chọn, Enter để mở{onPick ? ", Esc để đóng" : ""}.
      </p>
    </>
  );
}

export function SearchDialog() {
  const { open, setOpen } = useSearchDialog();
  const close = () => setOpen(false);
  return (
    <Modal open={open} onClose={close} title="Tìm kiếm" width={620} className="top-6 translate-y-0 sm:top-20">
      <SearchBox onPick={close} />
    </Modal>
  );
}
