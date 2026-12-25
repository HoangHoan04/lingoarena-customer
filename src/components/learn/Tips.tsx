"use client";

import { H2, Hanzi, IconBtn, Mixed, P, Table } from "@/components/kit";
import { speak } from "@/lib/speech";
import { hasHan } from "@/lib/lang";
import type { TipBlock, Tips } from "@/types/v2";
import { Languages, TriangleAlert, Volume2 } from "lucide-react";
import { Link } from "@/i18n/routing";

/** Nội dung mẹo, dùng cho trang mẹo và tấm trượt trong bài. */
export function TipBlocks({ blocks, compact }: { blocks: TipBlock[]; compact?: boolean }) {
  return (
    <div className={compact ? "flex flex-col gap-4" : "flex flex-col gap-6"}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "text":
            return (
              <section key={i} className="flex flex-col gap-2.5">
                {b.title && (
                  <H2>
                    <Mixed>{b.title}</Mixed>
                  </H2>
                )}
                {(b.body ?? "").split(/\n{2,}/).map((t, j) => (
                  <P key={j} className="text-base whitespace-pre-line">
                    <Mixed>{t}</Mixed>
                  </P>
                ))}
              </section>
            );
          case "table":
            return (
              <section key={i} className="flex flex-col gap-2.5">
                {b.title && (
                  <H2>
                    <Mixed>{b.title}</Mixed>
                  </H2>
                )}
                <Table
                  minWidth={280}
                  columns={(b.headers ?? []).map((label) => ({ label }))}
                  rows={(b.rows ?? []).map((r) => r.map((c, j) => <Mixed key={j}>{c}</Mixed>))}
                />
              </section>
            );
          case "example":
            return (
              <div key={i} className="flex items-center gap-3 p-4.5 rounded-[16px] bg-ground">
                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  {hasHan(b.text) ? (
                    <Hanzi text={b.text} pinyin={b.reading} size={26} />
                  ) : (
                    <p className="text-[17px] font-semibold leading-[1.5]">{b.text}</p>
                  )}
                  <p className="text-[15px] text-ink-2 leading-[1.5]">{b.translation}</p>
                </div>
                <IconBtn icon={Volume2} label={`Nghe: ${b.text}`} onClick={() => speak(b.text, hasHan(b.text) ? "zh-Hans" : "en")} />
              </div>
            );
          case "mistake":
            return (
              <section key={i} className="flex flex-col gap-2.5 p-4.5 rounded-[16px] bg-bad-soft">
                <h2 className="text-base font-semibold text-bad flex items-center gap-2">
                  <TriangleAlert size={20} aria-hidden />
                  Lỗi người Việt hay mắc
                </h2>
                <p className="text-base leading-[1.6]">
                  <s>
                    <Mixed>{b.wrong}</Mixed>
                  </s>
                  <br />
                  <span className="font-semibold">
                    <Mixed>{b.right}</Mixed>
                  </span>
                </p>
                {b.note && (
                  <p className="text-[15px] leading-[1.55] text-ink-2">
                    <Mixed>{b.note}</Mixed>
                  </p>
                )}
              </section>
            );
          case "hanviet":
            return (
              <section key={i} className="flex flex-col gap-2.5 p-4.5 rounded-[16px] bg-plum-soft">
                <h2 className="text-base font-semibold text-plum flex items-center gap-2">
                  <Languages size={20} aria-hidden />
                  Hán Việt giúp nhớ
                </h2>
                <p className="text-base leading-[1.65]">
                  <Mixed>{b.body}</Mixed>
                </p>
              </section>
            );
        }
      })}
    </div>
  );
}

export function TipWords({ words }: { words: Tips["words"] }) {
  const zh = words.some((w) => hasHan(w.text));
  if (zh)
    return (
      <div className="grid grid-cols-3 gap-2.5">
        {words.map((w) => (
          <Link
            key={w.itemId}
            href={[...w.text].length === 1 ? `/chinese/hanzi?char=${encodeURIComponent(w.text)}` : `/vocabulary/words/${w.itemId}`}
            title={w.meaningVi}
            className="flex flex-col items-center gap-0.5 py-3 px-1 rounded-[14px] bg-plum-soft text-ink no-underline min-w-0"
          >
            <span lang="zh-Hans" className="font-hanzi text-[26px] font-medium leading-[1.3]">
              {w.text}
            </span>
            <span className="text-sm text-ink-2">{w.reading}</span>
            <span className="text-xs text-ink-3 text-center truncate w-full">{w.meaningVi}</span>
          </Link>
        ))}
      </div>
    );
  return (
    <div className="flex flex-col">
      {words.map((w) => (
        <div key={w.itemId} className="flex items-center justify-between gap-2 border-b border-line-2 py-1">
          <Link href={`/vocabulary/words/${w.itemId}`} className="font-semibold text-ink no-underline flex items-center h-11 text-[15px]">
            {w.text}
          </Link>
          <span className="text-sm text-ink-2 min-w-0 flex-1 text-right">{w.meaningVi}</span>
          <IconBtn icon={Volume2} label={`Nghe ${w.text}`} className="text-brand" onClick={() => speak(w.text, "en", { url: w.audioUrl })} />
        </div>
      ))}
    </div>
  );
}
