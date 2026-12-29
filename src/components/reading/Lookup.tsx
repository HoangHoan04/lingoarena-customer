"use client";

import { Btn, Hanzi, IconBtn, Loading, Mixed, Modal, isNotReady } from "@/components/kit";
import { posVi } from "@/components/vocab/shared";
import { useSaveWord } from "@/hooks/useSaveWord";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { formatIpa } from "@/lib/vocab";
import { dictApi } from "@/services/v2";
import { vocabularyService } from "@/services/vocabulary.service";
import { translateService } from "@/services/translate.service";
import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck, BookmarkPlus, Volume2 } from "lucide-react";
import { Fragment, useMemo } from "react";

export type Gloss = { id?: string; text: string; reading?: string; meaningVi: string; pos?: string; examples?: { text: string; translation: string }[]; auto?: boolean };

/** Tra một từ: từ khóa của bài, từ điển 2.0, từ điển 1.0, cuối cùng là máy dịch. */
async function look(text: string, known: Gloss[]): Promise<Gloss | null> {
  const w = text.toLowerCase();
  const k = known.find((g) => g.text.toLowerCase() === w);
  try {
    const it = await dictApi.lookup(text);
    if (it) return { id: it.id, text: it.text, reading: it.reading, meaningVi: it.meaningVi, pos: posVi(it.partOfSpeech), examples: it.examples };
  } catch (e) {
    if (!isNotReady(e)) throw e;
    const r = await vocabularyService.paginationWords(0, 10, { keyword: w });
    const forms = [w, w.replace(/s$/, ""), w.replace(/e?d$/, ""), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/ies$/, "y"), w.replace(/es$/, "")];
    const v = r.data.find((x) => forms.includes(x.headword.toLowerCase()));
    if (v) return { id: v.id, text: v.headword, reading: formatIpa(v) || undefined, meaningVi: v.meaningVi, pos: posVi(v.partOfSpeech), examples: v.examples?.map((x) => ({ text: x.sentence, translation: x.translation })) };
  }
  if (k) return k;
  const t = await translateService.translate({ text, sourceLang: hasHan(text) ? "zh" : "en", targetLang: "vi" }).catch(() => null);
  const out = (t as { translatedText?: string } | null)?.translatedText;
  return out ? { text, meaningVi: out, auto: true } : null;
}

export function WordLookup({ word, onClose, known = [] }: { word: string | null; onClose: () => void; known?: Gloss[] }) {
  const q = useQuery({ queryKey: ["lookup", word], queryFn: () => look(word!, known), enabled: !!word, staleTime: Infinity, retry: false });
  const { save, saved } = useSaveWord();
  const g = q.data;
  const zh = hasHan(word);
  const on = !!g && saved.includes(g.text);
  return (
    <Modal open={!!word} onClose={onClose} title={g?.text ?? word ?? ""} hideTitle sheet>
      {word && (
        <>
          <div className="flex flex-col gap-1.5 pr-10">
            {zh ? <Hanzi text={g?.text ?? word} pinyin={g?.reading} size={40} /> : <h2 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-bold">{g?.text ?? word}</h2>}
            <div className="flex items-center gap-2.5">
              <IconBtn icon={Volume2} label="Nghe" className={zh ? "bg-plum-soft text-plum" : "bg-brand-soft text-brand"} onClick={() => speak(g?.text ?? word, zh ? "zh-Hans" : "en")} />
              <span className="text-base text-ink-3">{[!zh && g?.reading, g?.pos].filter(Boolean).join(", ")}</span>
            </div>
          </div>
          {q.isPending ? (
            <Loading className="py-6" small />
          ) : g ? (
            <>
              <p className="text-lg font-semibold">{g.meaningVi}</p>
              {g.auto && <p className="text-[13px] text-ink-3">Nghĩa do máy dịch, có thể chưa sát ngữ cảnh.</p>}
              {g.examples?.[0] && (
                <p className="text-base leading-[1.6] text-ink-2">
                  <Mixed>{g.examples[0].text}</Mixed>
                  <br />
                  {g.examples[0].translation}
                </p>
              )}
              <Btn block kind={zh ? "plum" : "pri"} icon={on ? BookmarkCheck : BookmarkPlus} disabled={on} onClick={() => void save({ id: g.id, text: g.text, meaningVi: g.meaningVi })}>
                {on ? "Đã lưu" : "Lưu vào sổ tay"}
              </Btn>
            </>
          ) : (
            <p className="text-base text-ink-2">Chưa tra được từ này.</p>
          )}
        </>
      )}
    </Modal>
  );
}

const split = (text: string): { t: string; w: boolean }[] => {
  if (hasHan(text) && typeof Intl !== "undefined" && "Segmenter" in Intl)
    return [...new Intl.Segmenter("zh", { granularity: "word" }).segment(text)].map((s) => ({ t: s.segment, w: !!s.isWordLike }));
  return text.split(/([A-Za-zÀ-ỹ]+(?:[’'-][A-Za-z]+)*)/).map((t, i) => ({ t, w: i % 2 === 1 }));
};

/** Đoạn chữ chạm từng từ để tra. */
export function Readable({ text, onWord, active, className }: { text: string; onWord: (w: string) => void; active?: string | null; className?: string }) {
  const parts = useMemo(() => split(text), [text]);
  return (
    <span lang={hasHan(text) ? "zh-Hans" : "en"} className={cn(hasHan(text) && "font-hanzi", className)}>
      {parts.map((p, i) =>
        p.w ? (
          <span
            key={i}
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onWord(p.t);
            }}
            className={cn("cursor-pointer rounded-[6px] hover:bg-gold-soft", active === p.t && "bg-gold-soft font-semibold")}
          >
            {p.t}
          </span>
        ) : (
          <Fragment key={i}>{p.t}</Fragment>
        ),
      )}
    </span>
  );
}
