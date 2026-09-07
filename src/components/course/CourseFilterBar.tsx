"use client";

import {
  useCourseStore,
  type CourseCefrLevel,
  type CourseExamType,
  type CoursePriceType,
} from "@/stores/useCourseStore";
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { ArrowUpDown, BookOpen, Filter, Flame, Sparkles } from "lucide-react";
import React from "react";

const EXAM_TYPE_TABS: { id: CourseExamType; label: string }[] = [
  { id: "all", label: "Tất cả khóa học" },
  { id: "ielts", label: "IELTS 4 Kỹ Năng" },
  { id: "toeic", label: "TOEIC Nghe - Đọc" },
  { id: "vstep", label: "VSTEP B1 - B2 - C1" },
  { id: "communication", label: "Giao Tiếp & Công Sở" },
  { id: "grammar", label: "Ngữ Pháp Chuyên Sâu" },
];

const CEFR_LEVELS: { id: CourseCefrLevel; label: string }[] = [
  { id: "all", label: "Mọi trình độ" },
  { id: "A1", label: "A1 (Mất gốc)" },
  { id: "A2", label: "A2 (Cơ bản)" },
  { id: "B1", label: "B1 (Trung cấp)" },
  { id: "B2", label: "B2 (Khá)" },
  { id: "C1", label: "C1 (Cao cấp)" },
];

const PRICE_TYPES: { id: CoursePriceType; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "free", label: "Miễn phí 100%" },
  { id: "pro", label: "Khóa VIP Pro" },
  { id: "mentor", label: "Kèm 1-1 Mentor" },
];

const SORT_OPTIONS = [
  { id: "popular", label: "Phổ biến nhất" },
  { id: "newest", label: "Mới cập nhật" },
  { id: "rating", label: "Đánh giá cao nhất" },
  { id: "price_asc", label: "Học phí: Thấp đến Cao" },
  { id: "price_desc", label: "Học phí: Cao đến Thấp" },
];

export default function CourseFilterBar() {
  const cefrAnchor = useComboboxAnchor();
  const priceAnchor = useComboboxAnchor();
  const sortAnchor = useComboboxAnchor();

  const {
    selectedExamType,
    setSelectedExamType,
    selectedCefrLevel,
    setSelectedCefrLevel,
    selectedPriceType,
    setSelectedPriceType,
    sortBy,
    setSortBy,
  } = useCourseStore();

  return (
    <div className="space-y-4 mb-8 select-none">
      {/* Category Tabs (Primary Filter) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {EXAM_TYPE_TABS.map((tab) => {
          const active = selectedExamType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedExamType(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer shadow-xs ${
                active
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25 scale-102"
                  : "bg-card text-muted-foreground hover:text-foreground hover:bg-muted border border-border"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-Filters Bar (CEFR, Price, Sort) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border shadow-xs">
        {/* Left Sub-filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* CEFR Level Pill Dropdown/Select */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground font-semibold flex items-center gap-1">
              <Filter className="size-3.5 text-primary" />
              <span>Trình độ:</span>
            </span>
            <Combobox
              value={selectedCefrLevel}
              onValueChange={(val) =>
                setSelectedCefrLevel((val || "all") as CourseCefrLevel)
              }
            >
              <div ref={cefrAnchor} className="w-36">
                <ComboboxTrigger className="flex h-8 w-full items-center justify-between rounded-xl border border-border bg-muted px-2.5 text-xs font-bold text-foreground outline-none">
                  <ComboboxValue>
                    {CEFR_LEVELS.find((l) => l.id === selectedCefrLevel)?.label || "Mọi trình độ"}
                  </ComboboxValue>
                </ComboboxTrigger>
              </div>
              <ComboboxContent anchor={cefrAnchor} className="min-w-0 w-[--anchor-width] z-50">
                <ComboboxList>
                  {CEFR_LEVELS.map((lvl) => (
                    <ComboboxItem key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </ComboboxItem>
                  ))}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>

          {/* Price Type Pill */}
          <div className="flex items-center gap-1.5 text-xs pl-2 border-l border-border">
            <span className="text-muted-foreground font-semibold">Loại:</span>
            <Combobox
              value={selectedPriceType}
              onValueChange={(val) =>
                setSelectedPriceType((val || "all") as CoursePriceType)
              }
            >
              <div ref={priceAnchor} className="w-36">
                <ComboboxTrigger className="flex h-8 w-full items-center justify-between rounded-xl border border-border bg-muted px-2.5 text-xs font-bold text-foreground outline-none">
                  <ComboboxValue>
                    {PRICE_TYPES.find((p) => p.id === selectedPriceType)?.label || "Tất cả"}
                  </ComboboxValue>
                </ComboboxTrigger>
              </div>
              <ComboboxContent anchor={priceAnchor} className="min-w-0 w-[--anchor-width] z-50">
                <ComboboxList>
                  {PRICE_TYPES.map((p) => (
                    <ComboboxItem key={p.id} value={p.id}>
                      {p.label}
                    </ComboboxItem>
                  ))}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>
        </div>

        {/* Right Sorting Selector */}
        <div className="flex items-center gap-1.5 text-xs">
          <ArrowUpDown className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground font-semibold">Sắp xếp:</span>
          <Combobox
            value={sortBy}
            onValueChange={(val) => setSortBy((val || "popular") as any)}
          >
            <div ref={sortAnchor} className="w-44">
              <ComboboxTrigger className="flex h-8 w-full items-center justify-between rounded-xl border border-border bg-muted px-2.5 text-xs font-bold text-foreground outline-none">
                <ComboboxValue>
                  {SORT_OPTIONS.find((s) => s.id === sortBy)?.label || "Phổ biến nhất"}
                </ComboboxValue>
              </ComboboxTrigger>
            </div>
            <ComboboxContent anchor={sortAnchor} className="min-w-0 w-[--anchor-width] z-50">
              <ComboboxList>
                {SORT_OPTIONS.map((s) => (
                  <ComboboxItem key={s.id} value={s.id}>
                    {s.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>
    </div>
  );
}
