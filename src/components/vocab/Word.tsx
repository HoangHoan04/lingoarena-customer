"use client";

import { Btn, Card, Chip, ErrorState, H2, Hanzi, Mixed, P, SkeletonList, isNotReady } from "@/components/kit";
import { PronReport, VoiceConsent } from "@/components/exercise/views-voice";
import { PageHead, TwoCol } from "@/components/shell";
import { useAssess } from "@/hooks/useAssess";
import { useSaveWord } from "@/hooks/useSaveWord";
import { Link } from "@/i18n/routing";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { relationLabel, slashIpa, wordImageUrl } from "@/lib/vocab";
import { dictApi } from "@/services/v2";
import { vocabularyService } from "@/services/vocabulary.service";
import type { Hanzi as HanziT } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck, BookmarkPlus, Mic, Square, Volume2 } from "lucide-react";
import { hearWord, posVi } from "./shared";

type View = {
  id: string;
  text: string;
  level?: string | null;
  pos?: string;
  sounds: { label: string; play: () => void }[];
  senses: { title: string; note?: string }[];
  examples: { text: string; reading?: string; translation: string }[];
  collocations: { text: string; meaning?: string | null }[];
  related: { label: string; items: { id: string; text: string; reading?: string; meaning?: string | null }[] }[];
  image?: string;
  hanViet?: string;
  reading?: string;
  chars?: HanziT[];
  inReview?: boolean;
};

async function load(id: string): Promise<View> {
  let word;
  try {
    word = await vocabularyService.getWord(id);
  } catch (e) {
    if (!isNotReady(e) && (e as { response?: { status?: number } }).response?.status !== 404) throw e;
  }
  if (word) {
    const w = word;
    const groups = new Map<string, View["related"][number]["items"]>();
    w.relations?.forEach((r) => {
      const k = relationLabel(r.relationType);
      groups.set(k, [...(groups.get(k) ?? []), { id: r.relatedVocabularyId, text: r.relatedHeadword || "", meaning: r.relatedMeaningVi }]);
    });
    return {
      id: w.id,
      text: w.headword,
      level: w.cefrLevel,
      pos: posVi(w.partOfSpeech),
      sounds: [
        ...(w.ipaUs || w.audioUsUrl ? [{ label: `Mỹ ${slashIpa(w.ipaUs)}`, play: () => hearWord(w) }] : []),
        ...(w.ipaUk || w.audioUkUrl ? [{ label: `Anh ${slashIpa(w.ipaUk)}`, play: () => hearWord(w, true) }] : []),
      ],
      senses: [{ title: w.meaningVi, note: w.definitionVi || w.definitionEn }],
      examples: w.examples?.map((e) => ({ text: e.sentence, translation: e.translation })) ?? (w.exampleEn ? [{ text: w.exampleEn, translation: w.exampleVi ?? "" }] : []),
      collocations: w.collocations?.map((c) => ({ text: c.collocation, meaning: c.meaningVi })) ?? [],
      related: [...groups].map(([label, items]) => ({ label, items: items.filter((i) => i.text) })),
      image: wordImageUrl(w) || undefined,
    };
  }
  const it = await dictApi.item(id);
  return {
    id: it.id,
    text: it.text,
    level: it.level,
    pos: posVi(it.partOfSpeech),
    sounds: [{ label: it.reading || "Nghe", play: () => speak(it.text, it.language, { url: it.audioUrl }) }],
    senses: [{ title: it.meaningVi, note: it.meaningEn }],
    examples: it.examples ?? [],
    collocations: it.collocations?.map((text) => ({ text })) ?? [],
    related: it.confusables?.length ? [{ label: "Dễ nhầm", items: it.confusables.map((c) => ({ id: c.id, text: c.text, reading: c.reading, meaning: c.meaningVi })) }] : [],
    hanViet: it.hanViet,
    reading: it.reading,
    chars: it.chars,
    inReview: it.inReview,
  };
}

/** Ô nói thử một từ, chấm ngay tại chỗ. */
export function TrySay({ text, tip }: { text: string; tip?: string }) {
  const { voice, busy, res, clear } = useAssess(text);
  const zh = hasHan(text);
  return (
    <Card className="flex flex-col gap-3">
      <H2>Luyện phát âm</H2>
      <P>{tip || "Nghe mẫu một lần, rồi nói lại. Máy chỉ ra chỗ cần sửa."}</P>
      {res?.result.available ? <PronReport result={res.result} text={text} mine={res.mine} compact /> : voice.on && voice.transcript ? <p className="text-[15px] text-ink-2">{voice.transcript}</p> : null}
      <Btn
        kind={voice.on ? "ok" : zh ? "plum" : "sec"}
        icon={voice.on ? Square : Mic}
        loading={busy}
        onClick={() => {
          if (res) clear();
          voice.toggle();
        }}
      >
        {voice.on ? "Đang nghe, chạm để dừng" : res ? "Nói lại" : "Nói thử"}
      </Btn>
      <VoiceConsent open={voice.asking} onAgree={voice.agree} onSkip={voice.refuse} />
    </Card>
  );
}

export function WordView({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["word", id], queryFn: () => load(id) });
  const { save, saved } = useSaveWord();
  if (q.isPending)
    return (
      <>
        <PageHead back="/vocabulary/dictionary" title="Từ điển" />
        <SkeletonList rows={4} />
      </>
    );
  if (q.isError)
    return (
      <>
        <PageHead back="/vocabulary/dictionary" title="Từ điển" />
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được từ này" />
      </>
    );
  const w = q.data;
  const zh = hasHan(w.text);
  const on = saved.includes(w.text) || w.inReview;
  return (
    <>
      <PageHead
        back="/vocabulary/dictionary"
        title={<Mixed>{w.text}</Mixed>}
        actions={
          <Btn icon={on ? BookmarkCheck : BookmarkPlus} disabled={on} onClick={() => void save({ id: w.id, text: w.text, meaningVi: w.senses[0]?.title })}>
            {on ? "Đã lưu" : "Lưu vào sổ tay"}
          </Btn>
        }
      />
      <TwoCol
        side={
          <>
            {w.collocations.length > 0 && (
              <Card className="flex flex-col gap-3.5">
                <H2>Đi cùng từ nào</H2>
                <div className="flex items-center flex-wrap gap-2">
                  {w.collocations.map((c) => (
                    <Chip key={c.text} tone="brand" className="h-auto py-1.5 whitespace-normal">
                      <Mixed>{c.text}</Mixed>
                      {c.meaning ? `: ${c.meaning}` : ""}
                    </Chip>
                  ))}
                </div>
              </Card>
            )}
            {w.related.map((g) => (
              <Card key={g.label} className="flex flex-col gap-2.5">
                <H2>{g.label}</H2>
                {g.items.map((r) => (
                  <Link key={r.id} href={`/vocabulary/words/${r.id}`} className="no-underline text-ink-2 text-base leading-[1.55] hover:underline">
                    <b className="text-ink">
                      <Mixed>{r.text}</Mixed>
                    </b>{" "}
                    {r.reading}
                    {r.meaning ? `: ${r.meaning}` : ""}
                  </Link>
                ))}
              </Card>
            ))}
            <TrySay text={w.text} />
          </>
        }
      >
        <Card className="flex flex-col gap-5.5 sm:p-7">
          {(w.level || w.pos || w.hanViet) && (
            <div className="flex items-center flex-wrap gap-2.5">
              {w.level && <Chip tone={zh ? "plum" : "violet"}>{w.level}</Chip>}
              {w.pos && <Chip tone="mute">{w.pos}</Chip>}
              {w.hanViet && <Chip tone="mute">Hán Việt: {w.hanViet}</Chip>}
            </div>
          )}
          {zh && <Hanzi text={w.text} pinyin={w.reading} size={56} />}
          <div className="flex items-center flex-wrap gap-3">
            {(w.sounds.length ? w.sounds : [{ label: "Nghe", play: () => speak(w.text, zh ? "zh-Hans" : "en") }]).map((x) => (
              <button key={x.label} type="button" onClick={x.play} className={`flex items-center gap-2 h-11 px-3.5 rounded-[12px] font-semibold text-[15px] ${zh ? "bg-plum-soft text-plum" : "bg-brand-soft text-brand"}`}>
                <Volume2 size={20} aria-hidden />
                {x.label}
              </button>
            ))}
          </div>
          {w.senses.map((s, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h2 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold">{w.senses.length > 1 ? `${i + 1}. ` : ""}{s.title}</h2>
              {s.note && s.note !== s.title && <P>{s.note}</P>}
            </div>
          ))}
          {w.examples.map((e, i) => (
            <p key={i} className="text-base leading-[1.6]">
              <Mixed>{e.text}</Mixed>
              {e.reading && <span className="block text-ink-3 text-sm">{e.reading}</span>}
              <br />
              <span className="text-ink-2">{e.translation}</span>
            </p>
          ))}
          {w.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={w.image} alt="" className="rounded-[16px] max-h-72 object-cover w-auto self-start" />
          )}
          {!!w.chars?.length && (
            <div className="flex flex-col gap-2.5">
              <H2>Từng chữ</H2>
              <div className="flex items-center flex-wrap gap-2.5">
                {w.chars.map((c) => (
                  <Link key={c.char} href={`/chinese/hanzi?char=${encodeURIComponent(c.char)}`} className="flex items-center gap-3 p-3 rounded-[16px] border border-line no-underline text-ink hover:bg-ground">
                    <Hanzi text={c.char} pinyin={c.pinyin} size={34} />
                    <span className="text-sm text-ink-2">
                      {c.hanViet}
                      <br />
                      {c.meaningVi}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      </TwoCol>
    </>
  );
}
