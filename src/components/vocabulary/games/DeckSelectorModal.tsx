"use client";

import { DeckCover } from "@/components/vocabulary";
import { Link } from "@/i18n/routing";
import { pickLocaleText } from "@/lib/locale-text";
import { cefrBadgeClass, deckCefrLevel } from "@/lib/vocab";
import { vocabularyService } from "@/services/vocabulary.service";
import { useToastStore } from "@/stores/useToastStore";
import type { VocabDeck } from "@/types/vocabulary";
import {
  BookOpen,
  CheckCircle2,
  Dice5,
  Layers3,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";

interface DeckSelectorProps {
  gameId: string;
  currentSlug?: string;
  onSelectDeck?: (deck: VocabDeck) => void;
  isOpen?: boolean;
  onClose?: () => void;
  isModal?: boolean;
}

const CEFR_TABS = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2"] as const;

export default function DeckSelectorModal({
  gameId,
  currentSlug,
  onSelectDeck,
  isOpen = true,
  onClose,
  isModal = false,
}: DeckSelectorProps) {
  const locale = useLocale();
  const { addToast } = useToastStore();
  const [decks, setDecks] = useState<VocabDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCefr, setSelectedCefr] = useState<string>("ALL");

  useEffect(() => {
    vocabularyService
      .paginationDecks(0, 48)
      .then((res) => setDecks(res.data || []))
      .catch((err) =>
        addToast(err?.message || "Không thể tải danh sách bộ từ vựng", "error"),
      )
      .finally(() => setLoading(false));
  }, [addToast]);

  const filteredDecks = useMemo(() => {
    return decks.filter((deck) => {
      const title = pickLocaleText(locale, deck.title, deck.titleEn).toLowerCase();
      const desc = pickLocaleText(locale, deck.description, deck.descriptionEn).toLowerCase();
      const q = search.toLowerCase().trim();
      const matchSearch = !q || title.includes(q) || desc.includes(q);

      const cefr = (deckCefrLevel(deck) || "").toUpperCase();
      const matchCefr =
        selectedCefr === "ALL" ||
        cefr === selectedCefr ||
        (selectedCefr === "A1" && !cefr);

      return matchSearch && matchCefr;
    });
  }, [decks, search, selectedCefr, locale]);

  const handlePickDeck = (deck: VocabDeck) => {
    if (onSelectDeck) {
      onSelectDeck(deck);
    }
  };

  const pickRandomDeck = () => {
    if (!decks.length) return;
    const eligible = decks.filter((d) => (d.itemCount || 0) >= 4);
    const pool = eligible.length > 0 ? eligible : decks;
    const randomDeck = pool[Math.floor(Math.random() * pool.length)];
    if (onSelectDeck) {
      onSelectDeck(randomDeck);
    }
  };

  if (isModal && !isOpen) return null;

  const content = (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm bộ từ vựng (Oxford, TOEIC, IELTS, Du lịch...)..."
            className="w-full h-11 pl-10 pr-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-colors shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* CEFR Level filter pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
          {CEFR_TABS.map((tab) => {
            const active = selectedCefr === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedCefr(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-primary text-white shadow-sm shadow-primary/25"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {tab === "ALL" ? "Tất cả" : tab}
              </button>
            );
          })}
        </div>

        {/* Quick Random Deck button */}
        <button
          type="button"
          onClick={pickRandomDeck}
          disabled={loading || decks.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold transition-all cursor-pointer shrink-0"
        >
          <Dice5 className="size-4" />
          <span>Bộ ngẫu nhiên</span>
        </button>
      </div>

      {/* Decks Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-36 rounded-3xl bg-slate-100 dark:bg-slate-800/60 animate-pulse border border-slate-200/60 dark:border-slate-800"
            />
          ))}
        </div>
      ) : filteredDecks.length === 0 ? (
        <div className="py-14 text-center rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
          <BookOpen className="size-10 mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            Không tìm thấy bộ từ vựng nào khớp với bộ lọc.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedCefr("ALL");
            }}
            className="text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            Xóa bộ lọc tìm kiếm
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDecks.map((deck) => {
            const isCurrent = currentSlug === deck.slug;
            const cefr = deckCefrLevel(deck);
            const title = pickLocaleText(locale, deck.title, deck.titleEn);
            const desc = pickLocaleText(locale, deck.description, deck.descriptionEn);

            return (
              <div
                key={deck.id}
                className={`group relative flex flex-col justify-between p-4 rounded-3xl border-2 transition-all duration-200 bg-white dark:bg-slate-900 shadow-2xs hover:shadow-md ${
                  isCurrent
                    ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-md ring-2 ring-primary/20"
                    : "border-slate-200/90 dark:border-slate-800 hover:border-primary/60"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-primary font-black text-xs">
                        <BookOpen className="size-4" />
                      </span>
                      {cefr && (
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${cefrBadgeClass(
                            cefr,
                          )}`}
                        >
                          CEFR {cefr}
                        </span>
                      )}
                    </div>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="size-3" /> Đang chơi
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white line-clamp-1 group-hover:text-primary transition-colors">
                      {title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {desc || "Luyện từ vựng chuyên sâu cùng trò chơi phản xạ."}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-400">
                    <strong className="text-slate-700 dark:text-slate-200">
                      {deck.itemCount || 0}
                    </strong>{" "}
                    từ vựng
                  </span>

                  {onSelectDeck ? (
                    <button
                      type="button"
                      onClick={() => handlePickDeck(deck)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        isCurrent
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          : "bg-primary hover:bg-primary/90 text-white shadow-sm shadow-primary/20 hover:scale-102"
                      }`}
                    >
                      <span>{isCurrent ? "Đang chọn" : "Bắt đầu"}</span>
                      <span>→</span>
                    </button>
                  ) : (
                    <Link
                      href={`/vocabulary/games/${gameId}?deck=${deck.slug}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-black shadow-sm shadow-primary/20 hover:scale-102 transition-all"
                    >
                      <span>Bắt đầu</span>
                      <span>→</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden">
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Layers3 className="size-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Đổi Bộ Thẻ Từ Vựng
                </h3>
                <p className="text-xs text-slate-500">
                  Chọn một bộ từ vựng mới để tiếp tục thử thách trò chơi
                </p>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            {content}
          </div>
        </div>
      </div>
    );
  }

  return content;
}
