"use client";

import { Btn, Card, ErrorState, Field, H2, Hanzi, SkeletonList, Tabs } from "@/components/kit";
import { ToneCurve } from "@/components/exercise/views-choice";
import { PageHead } from "@/components/shell";
import { speak } from "@/lib/speech";
import { learnApi } from "@/services/v2";
import type { PinyinTable } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { Volume2 } from "lucide-react";
import { useState } from "react";

type Tab = "tones" | "initials" | "finals" | "sandhi";

const hear = (char: string) => speak(char, "zh-Hans", { rate: 0.85 });

function Sounds({ rows }: { rows: PinyinTable["initials"] }) {
  return (
    <div className="grid grid grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))] gap-3">
      {rows.map((r) => (
        <button key={r.pinyin} type="button" onClick={() => hear(r.char)} aria-label={`Nghe ${r.pinyin}, ví dụ ${r.example}`} className="flex flex-col gap-1.5 p-4 rounded-[18px] bg-surface border border-line-2 text-ink text-left hover:bg-ground">
          <span className="flex items-center justify-between w-full">
            <span className="font-heading tracking-[-0.01em] text-balance text-[28px] font-bold text-plum">{r.pinyin}</span>
            <Volume2 size={18} className="text-ink-3" aria-hidden />
          </span>
          <span className="text-[15px]">
            {r.example}{" "}
            <span lang="zh-Hans" className="font-hanzi text-lg">
              {r.char}
            </span>
          </span>
          {r.tip && <span className="text-[13px] text-ink-2 leading-[1.45]">{r.tip}</span>}
        </button>
      ))}
    </div>
  );
}

export function PinyinView() {
  const q = useQuery({ queryKey: ["pinyin"], queryFn: learnApi.pinyin, staleTime: Infinity });
  const [tab, setTab] = useState<Tab>("tones");
  const [find, setFind] = useState("");
  const d = q.data;
  const syl = d?.syllables.filter((s) => !find.trim() || s.base.startsWith(find.trim().toLowerCase())).slice(0, find.trim() ? 24 : 4);
  return (
    <>
      <PageHead back="/learn/sections" title="Bảng pinyin" />
      <Tabs<Tab>
        tone="plum"
        value={tab}
        onChange={setTab}
        items={[
          { value: "tones", label: "Thanh điệu" },
          { value: "initials", label: "Thanh mẫu" },
          { value: "finals", label: "Vận mẫu" },
          { value: "sandhi", label: "Biến điệu" },
        ]}
      />
      {q.isPending && <SkeletonList rows={3} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {d && tab === "tones" && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
            {d.tones.map((t) => (
              <button key={t.tone} type="button" onClick={() => hear(t.char)} aria-label={`Nghe ${t.title}: ${t.example}`} className="flex flex-col gap-2.5 p-5 rounded-[20px] bg-surface border border-line-2 text-ink text-left hover:bg-ground">
                <span className="flex items-center justify-between w-full">
                  <span className="font-heading tracking-[-0.01em] text-balance text-[34px] font-bold">{t.example}</span>
                  <span lang="zh-Hans" className="font-hanzi text-[28px]">
                    {t.char}
                  </span>
                </span>
                <span className="text-plum w-full">
                  <ToneCurve n={String(t.tone || 5)} w="100%" h={64} stroke={5} />
                </span>
                <span className="font-semibold text-[15px]">{t.title}</span>
                <span className="text-sm text-ink-2 leading-[1.45]">{t.description}</span>
              </button>
            ))}
          </div>
          <Card className="flex flex-col gap-4">
            <div className="flex items-center flex-wrap justify-between gap-3">
              <H2>Ghép thử</H2>
              <Field label="Tìm âm tiết" hideLabel placeholder="Gõ âm, ví dụ: ma" value={find} onChange={(e) => setFind(e.target.value)} wrapClassName="sm:w-60" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {syl?.flatMap((s) =>
                s.tones.map((t) => (
                  <button key={s.base + t} type="button" onClick={() => hear(t)} className="flex items-center justify-center gap-2 h-13 rounded-[14px] bg-plum-soft text-plum font-semibold text-lg">
                    <Volume2 size={17} aria-hidden />
                    {t}
                  </button>
                )),
              )}
            </div>
            {!syl?.length && <p className="text-[15px] text-ink-3">Không có âm tiết này.</p>}
          </Card>
        </>
      )}
      {d && tab === "initials" && <Sounds rows={d.initials} />}
      {d && tab === "finals" && <Sounds rows={d.finals} />}
      {d && tab === "sandhi" && (
        <div className="flex flex-col gap-4">
          {d.sandhi.map((s) => (
            <Card key={s.title} className="flex flex-col gap-3">
              <H2>{s.title}</H2>
              <p className="text-base leading-[1.6] text-ink-2">{s.rule}</p>
              <div className="flex items-center flex-wrap gap-3">
                {s.examples.map((e) => (
                  <button key={e.text} type="button" onClick={() => hear(e.text)} className="flex items-center gap-3 p-3.5 rounded-[14px] bg-plum-soft text-ink">
                    <Volume2 size={18} className="text-plum" aria-hidden />
                    <Hanzi text={e.text} pinyin={e.pinyin} size={24} />
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      <div>
        <Btn kind="plum" href="/practice/pronunciation?lang=zh">
          Luyện nghe và nói thanh điệu
        </Btn>
      </div>
    </>
  );
}
