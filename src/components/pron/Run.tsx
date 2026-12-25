"use client";

import { PronReport, VoiceConsent } from "@/components/exercise/views-voice";
import { Bar, Btn, Empty, ErrorState, GuestGate, Hanzi, IconBtn, Loading, Wave } from "@/components/kit";
import { useAssess } from "@/hooks/useAssess";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { pronApi } from "@/services/v2";
import type { ExText, Lang } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Mic, Square, Volume2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const verdict = (v: number) => (v >= 85 ? "rõ rồi" : v >= 65 ? "sắp rõ rồi" : "nói lại thử nhé");

function Sentence({ line: s, last, onNext }: { line: ExText; last: boolean; onNext: (score?: number) => void }) {
  const { voice, busy, res, clear } = useAssess(s.text);
  const zh = hasHan(s.text);
  const r = res?.result;
  useEffect(() => stopSpeaking, []);
  const mic = () => {
    stopSpeaking();
    if (res) clear();
    voice.toggle();
  };
  return (
    <>
      <main className="flex flex-col gap-5.5 p-5 min-w-0 flex-1 w-full mx-auto max-w-[640px] sm:justify-center">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl font-bold leading-[1.3]">{r?.score != null ? `${Math.round(r.score)} điểm, ${verdict(r.score)}` : res ? "Nghe lại giọng của bạn" : "Nói câu này"}</h1>
        {res ? (
          <PronReport result={res.result} text={s.text} audioUrl={s.audioUrl} mine={res.mine} />
        ) : (
          <section className="flex flex-col items-center justify-center text-center gap-5.5 p-6 rounded-[28px] border-2 border-line-2 min-h-75 min-w-0 flex-1 sm:flex-none">
            {zh ? <Hanzi text={s.text} pinyin={s.reading} size={34} /> : <h2 className="font-heading tracking-[-0.01em] text-balance text-3xl font-bold leading-[1.35]">{s.text}</h2>}
            {s.translation && <p className="text-base text-ink-2">{s.translation}</p>}
            <IconBtn icon={Volume2} label="Nghe mẫu" size={64} iconSize={28} className={zh ? "bg-plum-soft text-plum" : "bg-brand-soft text-brand"} onClick={() => speak(s.ttsText || s.text, zh ? "zh-Hans" : "en", { url: s.audioUrl })} />
            {voice.on && (
              <>
                <div className="flex items-center w-full px-2.5">
                  <Wave bars={30} tone="ok" h={56} levels={voice.levels} />
                </div>
                {voice.transcript && <p className="text-[15px] text-ink-2">{voice.transcript}</p>}
              </>
            )}
          </section>
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[640px]">
        <Btn size={56} block kind={voice.on ? "ok" : zh ? "plum" : "pri"} icon={voice.on ? Square : Mic} loading={busy} onClick={mic}>
          {voice.on ? "Đang nghe, chạm để dừng" : res ? "Nói lại" : "Bấm để nói"}
        </Btn>
        {!voice.on && (
          <Btn kind={res ? "sec" : "txt"} block onClick={() => onNext(r?.score)}>
            {res ? (last ? "Xong" : "Câu tiếp") : "Bỏ qua, lúc này tôi không nói được"}
          </Btn>
        )}
      </footer>
      <VoiceConsent open={voice.asking} onAgree={voice.agree} onSkip={voice.refuse} />
    </>
  );
}

export function PronRun() {
  const p = useSearchParams();
  const qc = useQueryClient();
  const lang: Lang = p.get("lang") === "zh" ? "zh-Hans" : "en";
  const sound = p.get("sound") ?? undefined;
  const back = `/practice/pronunciation?lang=${lang === "en" ? "en" : "zh"}`;
  const q = useQuery({ queryKey: ["pron-sentences", lang, sound], queryFn: () => pronApi.sentences(lang, sound, 5), refetchOnWindowFocus: false, gcTime: 0 });
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const list = q.data ?? [];
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="flex items-center gap-3 p-4 w-full mx-auto max-w-[640px]">
        <IconBtn icon={X} label="Thoát" href={back} />
        <div className="min-w-0 flex-1">
          <Bar value={list.length ? (i / list.length) * 100 : 0} tone={lang === "en" ? "brand" : "plum"} h={10} label="Tiến độ" />
        </div>
      </header>
      <GuestGate title="Đăng nhập để chấm phát âm">
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : !list.length ? (
          <Empty icon={Mic} title="Chưa có câu cho âm này" action={<Btn href="/practice/pronunciation/run">Luyện câu bất kỳ</Btn>} />
        ) : list[i] ? (
          <Sentence
            key={i}
            line={list[i]}
            last={i + 1 >= list.length}
            onNext={(v) => {
              if (v != null) setScores((a) => [...a, v]);
              setI(i + 1);
              if (i + 1 >= list.length) void qc.invalidateQueries({ queryKey: ["pron"] });
            }}
          />
        ) : (
          <Empty
            icon={CircleCheck}
            tone="ok"
            title={avg != null ? `Trung bình ${avg} điểm` : "Xong bài nói"}
            action={
              <>
                <Btn
                  kind="sec"
                  onClick={() => {
                    setI(0);
                    setScores([]);
                    void q.refetch();
                  }}
                >
                  Luyện tiếp
                </Btn>
                <Btn href={back}>Xem các âm</Btn>
              </>
            }
          >
            {scores.length ? `Bạn đã nói ${scores.length} trên ${list.length} câu.` : "Bạn chưa thu câu nào lần này."}
          </Empty>
        )}
      </GuestGate>
    </div>
  );
}
