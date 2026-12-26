"use client";

import { Btn, Empty, ErrorState, Field, Modal, SkeletonList, TONE, type Tone } from "@/components/kit";
import { useDecks } from "@/components/vocab/Decks";
import { deckLook } from "@/components/vocab/shared";
import { useDebounced } from "@/hooks/useDebounced";
import { cn } from "@/lib/utils";
import { Check, NotebookPen, RotateCcw, Search, Sparkles, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { deckLine, DUE, NOTEBOOK } from "./deck";
import { STARTER, STARTER_ZH } from "./starter";

function Row({ icon: Icon, tone, title, desc, on, onClick }: { icon: LucideIcon; tone: Tone; title: string; desc: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("flex items-center gap-3.5 p-3 rounded-[16px] text-ink bg-surface text-left border-2 cursor-pointer", on ? "border-brand" : "border-line-2 hover:border-line")}
    >
      <span className={cn("flex items-center justify-center size-11 flex-none rounded-[12px]", TONE[tone])}>
        <Icon size={20} aria-hidden />
      </span>
      <span className="flex flex-col gap-0.5 min-w-0 flex-1 min-w-0">
        <span className="text-[15px] font-semibold">{title}</span>
        <span className="text-[13px] text-ink-3">{desc}</span>
      </span>
      {on && <Check size={20} aria-hidden />}
    </button>
  );
}

/** Hộp thoại chọn nguồn từ để chơi. */
export function DeckPicker({ open, current, onClose, onPick }: { open: boolean; current: string | null; onClose: () => void; onPick: (slug: string) => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Chơi với bộ nào?" width={480} sheet>
      {open && <Body current={current} onPick={onPick} />}
    </Modal>
  );
}

function Body({ current, onPick }: { current: string | null; onPick: (slug: string) => void }) {
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(current);
  const keyword = useDebounced(q.trim(), 300);
  const decks = useDecks(0, keyword, "ALL", 30);
  const row = (slug: string) => ({ on: pick === slug, onClick: () => setPick(slug) });
  return (
    <>
      <Field label="Tìm bộ thẻ" hideLabel icon={Search} placeholder="Tìm bộ thẻ" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex flex-col gap-2 overflow-y-auto max-h-[46dvh] -mx-1 px-1">
        {!keyword && (
          <>
            <Row icon={Sparkles} tone="gold" title="Từ khởi động" desc="40 từ tiếng Anh có sẵn, hợp với mọi trò" {...row(STARTER)} />
            <Row icon={Sparkles} tone="plum" title="Từ khởi động tiếng Trung" desc="24 từ HSK 1 có sẵn" {...row(STARTER_ZH)} />
            <Row icon={RotateCcw} tone="bad" title="Từ đến hạn ôn" desc="Những từ trong sổ tay cần ôn hôm nay" {...row(DUE)} />
            <Row icon={NotebookPen} tone="brand" title="Sổ tay của tôi" desc="Các từ bạn đã lưu" {...row(NOTEBOOK)} />
          </>
        )}
        {decks.isPending ? (
          <SkeletonList rows={4} />
        ) : decks.isError ? (
          <ErrorState error={decks.error} onRetry={() => void decks.refetch()} />
        ) : decks.data.data.length ? (
          decks.data.data.map((d) => <Row key={d.id} {...deckLook(d)} title={d.title} desc={deckLine(d)} {...row(d.slug)} />)
        ) : (
          <Empty icon={Search} title="Không có bộ thẻ nào khớp">
            Thử từ khóa ngắn hơn.
          </Empty>
        )}
      </div>
      <Btn block disabled={!pick} onClick={() => pick && onPick(pick)}>
        Chọn bộ này
      </Btn>
    </>
  );
}
