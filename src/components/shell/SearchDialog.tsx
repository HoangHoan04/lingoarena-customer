"use client";

import { Empty, errorMessage, Field, Loading, Modal } from "@/components/kit";
import { useDebounced } from "@/hooks/useDebounced";
import { Link } from "@/i18n/routing";
import { appApi } from "@/services/v2";
import type { SearchGroups } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search, SearchX } from "lucide-react";
import { useState } from "react";
import { create } from "zustand";

export const useSearchDialog = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

const GROUPS: [keyof SearchGroups, string][] = [
  ["units", "Đơn vị"],
  ["lessons", "Bài học"],
  ["words", "Từ và chữ"],
  ["decks", "Bộ thẻ"],
  ["grammar", "Ngữ pháp"],
  ["stories", "Truyện"],
  ["exams", "Đề thi"],
  ["pages", "Trang"],
];

const PAGES = [
  { id: "p1", title: "Từ điển", subtitle: "Tra tiếng Anh, tiếng Việt, pinyin, chữ Hán", href: "/vocabulary/dictionary" },
  { id: "p2", title: "Ôn thẻ đến hạn", subtitle: "Lịch ôn hôm nay", href: "/review" },
  { id: "p3", title: "Luyện thi", subtitle: "TOEIC, IELTS, VSTEP, Aptis, HSK", href: "/exams" },
  { id: "p4", title: "Trò chơi từ vựng", subtitle: "19 trò chơi ngắn", href: "/vocabulary/games" },
];

export function SearchDialog() {
  const { open, setOpen } = useSearchDialog();
  const [q, setQ] = useState("");
  const term = useDebounced(q.trim(), 250);
  const res = useQuery({
    queryKey: ["search", term],
    queryFn: () => appApi.search(term),
    enabled: open && term.length > 0,
    retry: false,
  });
  const groups = term
    ? GROUPS.map(([k, label]) => ({ label, rows: res.data?.[k] ?? [] })).filter((g) => g.rows.length)
    : [{ label: "Đi nhanh", rows: PAGES }];
  const close = () => setOpen(false);
  return (
    <Modal open={open} onClose={close} title="Tìm kiếm" width={620} className="top-6 translate-y-0 sm:top-20">
      <Field
        label="Tìm bài học, từ, đề thi hoặc trang"
        hideLabel
        icon={Search}
        placeholder="Tìm bài học, từ, đề thi hoặc trang"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
      />
      {term && res.isLoading ? (
        <Loading label="Đang tìm" />
      ) : res.isError && term ? (
        <p className="text-[15px] text-ink-2">{errorMessage(res.error)}</p>
      ) : groups.length === 0 ? (
        <Empty icon={SearchX} title={`Không thấy “${term}”`} className="py-6">
          Thử gõ ngắn hơn, hoặc gõ không dấu.
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <section key={g.label} className="flex flex-col">
              <h3 className="text-[13px] font-semibold text-ink-3 pb-1">{g.label}</h3>
              {g.rows.map((r) => (
                <Link
                  key={r.id + r.href}
                  href={r.href}
                  onClick={close}
                  className="flex items-center gap-3 min-h-13 px-2.5 -mx-2.5 rounded-[12px] no-underline text-ink hover:bg-ground"
                >
                  <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-[15px] font-semibold">{r.title}</span>
                    {r.subtitle && <span className="text-[13px] text-ink-3">{r.subtitle}</span>}
                  </span>
                  <ChevronRight size={18} className="text-ink-3" aria-hidden />
                </Link>
              ))}
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
