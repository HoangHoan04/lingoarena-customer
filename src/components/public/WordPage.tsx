"use client";

import { Btn, Card, Chip, H2, P } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { TrySay } from "@/components/vocab/Word";
import { hearWord, posVi } from "@/components/vocab/shared";
import { useSaveWord } from "@/hooks/useSaveWord";
import { Link } from "@/i18n/routing";
import { stressOf, tipsOf } from "@/lib/pronounce";
import type { WordPageData } from "@/lib/public-data";
import { relationLabel, slashIpa, wordImageUrl } from "@/lib/vocab";
import { wordSlug } from "@/lib/word-slug";
import { cap, ordinal, wordAnswer, wordQuiz } from "@/lib/word-text";
import { BookmarkCheck, BookmarkPlus, Volume2 } from "lucide-react";
import { Credit } from "./Credit";
import { MiniQuiz } from "./MiniQuiz";

/** Trang công khai của một từ: trả lời ngay, rồi tới cách dùng, phát âm, bài thử và từ liên quan. */
export function WordPage({ data }: { data: WordPageData }) {
  const { entries, more } = data;
  const w = entries[0];
  const { save, saved } = useSaveWord();
  const on = saved.includes(w.headword);
  const ipa = w.ipaUk || w.ipaUs;
  const tips = tipsOf(ipa);
  const stress = stressOf(ipa);
  const related = new Map<string, { text: string; meaning?: string | null }[]>();
  entries.forEach((e) =>
    e.relations?.forEach((r) => {
      if (!r.relatedHeadword) return;
      const k = relationLabel(r.relationType);
      const list = related.get(k) ?? [];
      if (!list.some((x) => x.text === r.relatedHeadword)) related.set(k, [...list, { text: r.relatedHeadword, meaning: r.relatedMeaningVi }]);
    }),
  );
  const image = entries.map(wordImageUrl).find(Boolean);
  const row = "flex items-baseline gap-2 min-h-11 py-2 border-b border-line-2 last:border-b-0 no-underline text-ink-2 text-base hover:underline";
  return (
    <>
      <PageHead
        title={<span lang="en">{w.headword}</span>}
        actions={
          <Btn icon={on ? BookmarkCheck : BookmarkPlus} disabled={on} onClick={() => void save({ id: w.id, text: w.headword, meaningVi: w.meaningVi })}>
            {on ? "Đã lưu" : "Lưu vào sổ tay"}
          </Btn>
        }
      />
      <TwoCol
        side={
          <>
            <TrySay text={w.headword} />
            {[...related].map(([label, items]) => (
              <Card key={label} className="flex flex-col gap-1">
                <H2>{label}</H2>
                {items.map((r) => (
                  <Link key={r.text} href={`/tu-vung/${wordSlug(r.text)}`} className={row}>
                    <b className="text-ink" lang="en">
                      {r.text}
                    </b>
                    {r.meaning}
                  </Link>
                ))}
              </Card>
            ))}
            {more.length > 0 && (
              <Card className="flex flex-col gap-1">
                <H2>Từ khác trình độ {w.cefrLevel}</H2>
                {more.map((r) => (
                  <Link key={r.slug} href={`/tu-vung/${r.slug}`} className={row}>
                    <b className="text-ink" lang="en">
                      {r.headword}
                    </b>
                    {r.meaningVi}
                  </Link>
                ))}
              </Card>
            )}
          </>
        }
      >
        <Card className="flex flex-col gap-4 sm:p-7">
          <p className="text-[17px] sm:text-lg leading-[1.6] text-ink">{wordAnswer(data)}</p>
          <div className="flex items-center flex-wrap gap-3">
            {[
              { k: "Mỹ", ipa: w.ipaUs, uk: false },
              { k: "Anh", ipa: w.ipaUk, uk: true },
            ]
              .filter((x) => x.ipa)
              .map((x) => (
                <button key={x.k} type="button" onClick={() => hearWord(w, x.uk)} className="flex items-center gap-2 h-11 px-3.5 rounded-[12px] font-semibold text-[15px] bg-brand-soft text-brand">
                  <Volume2 size={20} aria-hidden />
                  <span className="sr-only">Nghe giọng </span>
                  {x.k} {slashIpa(x.ipa)}
                </button>
              ))}
          </div>
        </Card>
        {entries.map((e) => (
          <Card key={e.id} className="flex flex-col gap-4 sm:p-7">
            <div className="flex items-center flex-wrap gap-2.5">
              <H2>
                {cap(e.headword)} ({posVi(e.partOfSpeech)}): {e.meaningVi}
              </H2>
              {e.cefrLevel && <Chip tone="violet">{e.cefrLevel}</Chip>}
            </div>
            {e.definitionVi && <P className="text-base">{e.definitionVi}</P>}
            {e.definitionEn && (
              <p className="text-base text-ink-2 leading-[1.6]" lang="en">
                {e.definitionEn}
              </p>
            )}
            {!!e.examples?.length && (
              <div className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Ví dụ</h3>
                <ul className="flex flex-col gap-3">
                  {e.examples.map((x, i) => (
                    <li key={i} className="text-base leading-[1.6]">
                      <span lang="en">{x.sentence}</span>
                      <br />
                      <span className="text-ink-2">{x.translation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!!e.collocations?.length && (
              <div className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Hay đi cùng</h3>
                <ul className="flex items-center flex-wrap gap-2">
                  {e.collocations.map((c) => (
                    <li key={c.collocation}>
                      <Chip className="h-auto py-1.5 whitespace-normal">
                        <span lang="en">{c.collocation}</span>
                        {c.meaningVi ? `: ${c.meaningVi}` : ""}
                      </Chip>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ))}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`${w.headword}: ${w.meaningVi}`} loading="lazy" className="rounded-[16px] max-h-72 object-cover w-auto self-start" />
        )}
        {(tips.length > 0 || stress) && (
          <Card className="flex flex-col gap-4 sm:p-7">
            <H2>Phát âm “{w.headword}”: chỗ người Việt hay sai</H2>
            {stress && <P className="text-base">Nhấn vào âm tiết thứ {ordinal(stress)}: đọc to hơn, dài hơn và cao hơn các âm còn lại. Đọc đều đều như tiếng Việt thì người nghe khó nhận ra từ.</P>}
            {tips.length > 0 && (
              <dl className="flex flex-col gap-3">
                {tips.map((t) => (
                  <div key={t.sound} className="flex flex-col gap-1">
                    <dt className="font-semibold text-base">{t.sound.startsWith("/") ? `Âm ${t.sound}` : cap(t.sound)}</dt>
                    <dd className="text-base leading-[1.6] text-ink-2">{t.text}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
        )}
        <MiniQuiz questions={wordQuiz(data)} />
        <Credit updatedAt={data.updatedAt} />
      </TwoCol>
    </>
  );
}
