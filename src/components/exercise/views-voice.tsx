"use client";

import { Av, Btn, Hanzi, IconBtn, KV, Modal, Wave } from "@/components/kit";
import { useSettings } from "@/hooks/useLearn";
import { micError, startRecording, type Recorder, type Recording } from "@/lib/exercise/recorder";
import { hasHan } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores/useToastStore";
import type { GradeResult, PronResult } from "@/types/v2";
import { Lightbulb, Play, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bubble, Choices, Glossed as GlossText, Host, Instruction, MicBtn, pinyinOf, say, SpeakBtn, useAutoPlay, type ViewProps } from "./parts";

/** Hỏi đồng ý dùng giọng nói, chỉ một lần, rút lại được trong Hồ sơ. */
export function VoiceConsent({
  open,
  onAgree,
  onSkip,
  retentionDays,
}: {
  open: boolean;
  onAgree: (keep: boolean) => void;
  onSkip: () => void;
  retentionDays?: number | null;
}) {
  const [keep, setKeep] = useState(false);
  return (
    <Modal open={open} onClose={onSkip} title="Cho phép dùng giọng nói của bạn?" sheet>
      <p className="text-base leading-[1.6] text-ink-2">
        Bản ghi được gửi tới dịch vụ chấm phát âm để tính điểm. Chúng tôi không dùng giọng của bạn cho quảng cáo. Bạn rút lại
        đồng ý và xóa bản ghi trong Hồ sơ, mục Quyền riêng tư.
      </p>
      <label className="flex items-center items-start gap-3 text-[15px] leading-[1.5]">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-5 flex-none mt-0.5 accent-[var(--brand)] flex-none" />
        <span>
          Cho phép giữ bản ghi{retentionDays ? ` ${retentionDays} ngày` : ""} để tôi nghe lại tiến bộ của mình
        </span>
      </label>
      <Btn size={56} block onClick={() => onAgree(keep)}>
        Đồng ý và mở micro
      </Btn>
      <Btn kind="txt" block onClick={onSkip}>
        Không, bỏ qua câu nói
      </Btn>
    </Modal>
  );
}

/** Hỏi đồng ý ghi âm một lần, rồi mới chạy việc cần micro. */
export function useVoiceConsent() {
  const { settings, save } = useSettings();
  const [next, setNext] = useState<(() => void) | null>(null);
  const agreed = useRef(false);
  return {
    ask: (go: () => void) => (settings.privacy.voiceConsent || agreed.current ? go() : setNext(() => go)),
    modal: (
      <VoiceConsent
        open={!!next}
        onSkip={() => setNext(null)}
        onAgree={(keepRecordings) => {
          agreed.current = true;
          save.mutate({ privacy: { voiceConsent: true, keepRecordings } }, { onSuccess: () => next?.() });
          setNext(null);
        }}
      />
    ),
  };
}

export function useVoice({ lang, onDone, maxSeconds = 20 }: { lang: string; onDone: (r: Recording) => void; maxSeconds?: number }) {
  const { settings, save } = useSettings();
  const toast = useToastStore((s) => s.addToast);
  const rec = useRef<Recorder | null>(null);
  const [on, setOn] = useState(false);
  const [asking, setAsking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [levels, setLevels] = useState<number[]>([]);
  const agreed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback(async () => {
    clearTimeout(timer.current);
    const r = rec.current;
    rec.current = null;
    setOn(false);
    if (r) onDone(await r.stop());
  }, [onDone]);

  const open = async () => {
    try {
      setTranscript("");
      setLevels([]);
      rec.current = await startRecording({
        lang,
        onTranscript: setTranscript,
        onLevel: (v) => setLevels((l) => [...l.slice(-29), v]),
      });
      setOn(true);
      timer.current = setTimeout(() => void stop(), maxSeconds * 1000);
    } catch (e) {
      toast(micError(e), "error", 6000);
    }
  };
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      rec.current?.cancel();
    },
    [],
  );
  return {
    on,
    transcript,
    levels,
    asking,
    toggle: () => {
      if (on) return void stop();
      if (!settings.privacy.voiceConsent && !agreed.current) return setAsking(true);
      void open();
    },
    agree: (keepRecordings: boolean) => {
      agreed.current = true;
      setAsking(false);
      save.mutate({ privacy: { voiceConsent: true, keepRecordings } });
      void open();
    },
    refuse: () => setAsking(false),
  };
}

const W_CLS = {
  GOOD: "text-ok",
  CLOSE: "text-amber border-b-3 border-dashed border-amber",
  BAD: "text-bad border-b-3 border-dotted border-bad",
};
const TONES = ["", "ngang", "đi lên", "xuống rồi lên", "rơi nhanh", "nhẹ"];

export function PronReport({ result, text, audioUrl, mine, compact }: { result: PronResult; text: string; audioUrl?: string; mine?: string; compact?: boolean }) {
  const zh = hasHan(text);
  const weak = result.words?.find((w) => w.status !== "GOOD");
  return (
    <div className="flex flex-col gap-5">
      <p lang={zh ? "zh-Hans" : "en"} className={cn("font-bold leading-[1.6]", zh ? "font-hanzi text-3xl" : "font-heading tracking-[-0.01em] text-balance", !zh && (compact ? "text-2xl" : "text-[28px]"))}>
        {result.words?.length
          ? result.words.map((w, i) => (
              <span key={i}>
                <span className={W_CLS[w.status]}>
                  {w.word}
                  <span className="sr-only">{w.status === "GOOD" ? "" : " (cần sửa)"}</span>
                </span>
                {zh ? "" : " "}
              </span>
            ))
          : text}
      </p>
      {weak && (weak.tip || weak.tone) && (
        <section className="flex flex-col gap-3.5 p-4.5 rounded-[20px] bg-ground">
          <div className="flex items-center justify-between gap-2.5">
            <h2 className="text-base font-semibold leading-[1.45]">
              {weak.tone?.expected
                ? `Thanh ${weak.tone.expected} trong “${weak.word}”`
                : `Chỗ cần sửa: “${weak.word}”`}
            </h2>
            {weak.score != null && <span className="font-bold text-amber">{Math.round(weak.score)}</span>}
          </div>
          <p className="text-[15px] leading-[1.6] text-ink-2">
            {weak.tip ||
              (weak.tone?.heard
                ? `Bạn đọc giống thanh ${weak.tone.heard} (${TONES[weak.tone.heard]}), cần đọc thanh ${weak.tone.expected} (${TONES[weak.tone.expected]}).`
                : "Nghe mẫu rồi đọc lại chậm hơn.")}
          </p>
        </section>
      )}
      <div className="flex items-center flex-wrap gap-2.5">
        <Btn kind="sec" size={44} icon={Volume2} onClick={() => say({ text, audioUrl })}>
          Nghe mẫu
        </Btn>
        {mine && (
          <Btn kind="sec" size={44} icon={Play} onClick={() => void new Audio(mine).play()}>
            Nghe bạn
          </Btn>
        )}
      </div>
      {(result.score != null || result.fluency != null) && (
        <KV
          rows={[
            ...(result.score != null ? [["Điểm cả câu", `${Math.round(result.score)}/100`] as [string, string]] : []),
            ...(result.fluency != null ? [["Trôi chảy", `${Math.round(result.fluency)}/100`] as [string, string]] : []),
          ]}
        />
      )}
      {result.method === "transcript" && (
        <p className="text-[13px] text-ink-3 leading-[1.5]">Điểm này so chữ máy nghe được với câu mẫu, chưa chấm từng âm.</p>
      )}
    </div>
  );
}

const canGrade = (r: GradeResult) => r.available && r.method;

/** E10: nói lại câu, có kết quả từng từ. */
export function E10({ ex, finish, ctx, locked, onMute }: ViewProps<"E10"> & { onMute?: () => void }) {
  const { prompt } = ex.payload;
  const zh = hasHan(prompt.text);
  const toast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ g: GradeResult; mine: string } | null>(null);
  useAutoPlay(ctx, ex.id, () => say(prompt));

  const voice = useVoice({
    lang: zh ? "zh-CN" : ctx.settings.learning.accent === "UK" ? "en-GB" : "en-US",
    onDone: useCallback(
      async (r: Recording) => {
        setBusy(true);
        try {
          const g = await ctx.grade!({ audioBase64: r.base64, mimeType: r.mimeType, transcript: r.transcript || undefined });
          if (!canGrade(g)) {
            toast("Chưa chấm được câu nói lúc này, bạn làm tiếp câu sau nhé.", "info", 5000);
            finish({ skipped: true }, { correct: true, unavailable: true });
          } else if (g.pronunciation && !g.pronunciation.heard) {
            toast("Chúng tôi chưa nghe rõ, nói lại nhé.", "warning");
          } else setRes({ g, mine: r.url });
        } catch (e) {
          const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
          toast(m || "Chưa chấm được. Bạn thử lại hoặc bỏ qua câu này.", "error", 5000);
        } finally {
          setBusy(false);
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [ex.id],
    ),
  });
  const next = (g: GradeResult) =>
    finish({ gradeId: g.gradeId }, { correct: g.correct, score: g.score, gradeId: g.gradeId, note: g.feedback });

  if (res && !locked) {
    const p = res.g.pronunciation;
    return (
      <>
        <Instruction>{res.g.correct ? "Nghe rõ rồi" : (res.g.score ?? 0) >= 50 ? "Bạn nói gần đúng rồi" : "Thử lại lần nữa nhé"}</Instruction>
        <PronReport result={p ?? { available: true, method: "none", heard: true, score: res.g.score }} text={prompt.text} audioUrl={prompt.audioUrl} mine={res.mine} />
        <div className="flex items-center gap-2.5 mt-auto pt-3">
          <Btn kind="sec" size={56} className="flex-1" onClick={() => setRes(null)}>
            Nói lại
          </Btn>
          <Btn size={56} kind={ctx.tone === "plum" ? "plum" : "pri"} className="flex-1" onClick={() => next(res.g)}>
            Tiếp tục
          </Btn>
        </div>
      </>
    );
  }
  return (
    <>
      <Instruction>Nói câu này</Instruction>
      <div className="flex items-center items-start gap-3.5 p-4.5 rounded-[20px] bg-ground">
        <SpeakBtn tone={ctx.tone} size={52} onPlay={() => say(prompt)} />
        <div className="flex flex-col gap-1 min-w-0 flex-1 min-w-0">
          {zh ? (
            <Hanzi text={prompt.text} pinyin={pinyinOf(ctx, prompt.reading)} size={28} />
          ) : (
            <p className="text-[21px] font-semibold leading-[1.5] pt-1.5">{prompt.text}</p>
          )}
          {prompt.translation && <p className="text-[15px] text-ink-2 leading-[1.5]">{prompt.translation}</p>}
        </div>
      </div>
      <div className="min-w-0 flex-1 flex flex-col justify-center py-4 min-h-45">
        <MicBtn tone={ctx.tone} on={voice.on} busy={busy} onClick={voice.toggle} />
        {voice.transcript && <p className="text-center text-[15px] text-ink-2 pt-3.5">{voice.transcript}</p>}
      </div>
      {!locked && (
        <div className="flex flex-col gap-2">
          <Btn kind="sec" block onClick={() => finish({ skipped: true })}>
            Bỏ qua
          </Btn>
          {onMute && (
            <Btn kind="txt" block onClick={onMute}>
              Không nói được lúc này
            </Btn>
          )}
        </div>
      )}
      <VoiceConsent open={voice.asking} onAgree={voice.agree} onSkip={voice.refuse} />
    </>
  );
}

/** E11: trả lời bằng lời nói, AI chấm nội dung. */
export function E11({ ex, finish, ctx, locked, onMute }: ViewProps<"E11"> & { onMute?: () => void }) {
  const { prompt, sampleAnswers, maxSeconds } = ex.payload;
  const toast = useToastStore((s) => s.addToast);
  const zh = hasHan(prompt.text);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  useAutoPlay(ctx, ex.id, () => say(prompt));
  const voice = useVoice({
    lang: zh ? "zh-CN" : "en-US",
    maxSeconds: maxSeconds || 30,
    onDone: useCallback(
      async (r: Recording) => {
        setBusy(true);
        try {
          const g = await ctx.grade!({ audioBase64: r.base64, mimeType: r.mimeType, transcript: r.transcript || undefined });
          if (!canGrade(g)) {
            toast("Chưa chấm được câu nói lúc này, bạn làm tiếp câu sau nhé.", "info", 5000);
            finish({ skipped: true }, { correct: true, unavailable: true });
          } else if (g.pronunciation && !g.pronunciation.heard) toast("Chúng tôi chưa nghe rõ, nói lại nhé.", "warning");
          else
            finish(
              { gradeId: g.gradeId },
              { correct: g.correct, score: g.score, gradeId: g.gradeId, note: g.feedback, expected: g.correct ? undefined : sampleAnswers[0] },
            );
        } catch (e) {
          const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
          toast(m || "Chưa chấm được. Bạn thử lại hoặc bỏ qua câu này.", "error", 5000);
        } finally {
          setBusy(false);
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [ex.id],
    ),
  });
  return (
    <>
      <Instruction>Trả lời thành tiếng</Instruction>
      <Bubble who="M" partner>
        <button type="button" onClick={() => say(prompt)} className="p-0 bg-transparent text-left text-ink">
          {zh ? <Hanzi text={prompt.text} pinyin={pinyinOf(ctx, prompt.reading)} size={22} /> : prompt.text}
        </button>
      </Bubble>
      {hint && (
        <div className="p-4 rounded-[16px] bg-gold-soft flex flex-col gap-1">
          <span className="text-sm font-semibold text-gold-deep">Có thể trả lời</span>
          <p className="text-base leading-[1.55]">{sampleAnswers[0]}</p>
        </div>
      )}
      {(voice.on || voice.transcript) && (
        <div className="p-4 rounded-[16px] border border-line flex flex-col gap-1.5">
          <span className="text-sm text-ink-3">{voice.on ? "Bạn đang nói" : "Bạn đã nói"}</span>
          <p className="text-[17px] leading-[1.55]">{voice.transcript || "…"}</p>
        </div>
      )}
      <div className="min-w-0 flex-1 flex flex-col justify-center gap-4.5 py-3 min-h-45">
        {voice.on && (
          <div className="px-10">
            <Wave bars={30} h={44} done={1} levels={voice.levels} tone={ctx.tone} />
          </div>
        )}
        <MicBtn tone={ctx.tone} on={voice.on} busy={busy} onClick={voice.toggle} />
      </div>
      {!locked && (
        <div className="flex flex-col gap-2">
          <Btn
            kind="sec"
            block
            icon={Lightbulb}
            onClick={() => {
              setHint((v) => !v);
              ctx.onHint?.();
            }}
          >
            {hint ? "Ẩn gợi ý" : "Gợi ý cách trả lời"}
          </Btn>
          <div className="flex items-center justify-center flex-wrap">
            <Btn kind="txt" onClick={() => finish({ skipped: true })}>
              Bỏ qua
            </Btn>
            {onMute && (
              <Btn kind="txt" onClick={onMute}>
                Không nói được lúc này
              </Btn>
            )}
          </div>
        </div>
      )}
      <VoiceConsent open={voice.asking} onAgree={voice.agree} onSkip={voice.refuse} />
    </>
  );
}

const SP_TONES = ["violet", "amber", "ok", "plum"] as const;

/** E13: câu chuyện, câu hỏi xen giữa các dòng thoại. */
export function E13({ ex, finish, ctx, locked }: ViewProps<"E13">) {
  const { title, lines, questions, glosses } = ex.payload;
  const speakers = [...new Set(lines.map((l) => l.speaker))];
  const [step, setStep] = useState(1);
  const [keys, setKeys] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | undefined>();
  const end = useRef<HTMLDivElement>(null);
  // Câu hỏi đang chờ: câu hỏi đầu tiên chưa trả lời, đặt sau dòng đã hiện
  const qi = keys.length;
  const q = questions[qi];
  const pending = q && step >= Math.min(q.afterLine, lines.length) && step >= 1 ? q : undefined;
  const over = step >= lines.length && qi >= questions.length;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [step, qi, picked]);
  useAutoPlay(ctx, `${ex.id}-${step}`, () => lines[step - 1] && say(lines[step - 1]));
  const colour = (s: string) => SP_TONES[speakers.indexOf(s) % SP_TONES.length];
  return (
    <>
      <div className="flex items-end gap-3.5">
        <Host partner size={92} />
        <div className="flex flex-col gap-1 min-w-0 flex-1 pb-1">
          <span className="text-sm text-ink-3">Câu chuyện</span>
          <Instruction>{title}</Instruction>
        </div>
      </div>
      {lines.slice(0, step).map((l, i) => (
        <div key={i} className="flex items-center items-start gap-2.5 animate-rise">
          <Av name={l.speaker} tone={colour(l.speaker)} size={38} />
          <IconBtn icon={Volume2} size={36} label={`Nghe câu của ${l.speaker}`} onClick={() => say(l)} className={cn("-mx-1", `text-${colour(l.speaker)}`)} />
          <div className="min-w-0 flex-1 pt-1 min-w-0">
            {hasHan(l.text) ? (
              <Hanzi text={l.text} pinyin={pinyinOf(ctx, l.reading)} size={22} />
            ) : (
              <p className="text-[17px] leading-[1.55]">
                <GlossText text={l.text} glosses={glosses} onHint={ctx.onHint} />
              </p>
            )}
            {locked && l.translation && <p className="text-sm text-ink-3 leading-[1.5]">{l.translation}</p>}
          </div>
        </div>
      ))}
      {pending && !locked && (
        <section className="flex flex-col gap-3 p-4.5 rounded-[20px] bg-ground animate-rise">
          <h2 className="text-base font-semibold leading-[1.45]">{pending.question}</h2>
          <Choices options={pending.options} value={picked} onPick={setPicked} tone={ctx.tone} locked={!!picked} correctKey={pending.correctKey} ctx={ctx} />
          {picked && pending.explanation && <p className="text-[15px] leading-[1.55] text-ink-2">{pending.explanation}</p>}
        </section>
      )}
      <div ref={end} />
      {!locked && (
        <Btn
          size={56}
          block
          kind={ctx.tone === "plum" ? "plum" : "pri"}
          disabled={!!pending && !picked}
          data-next
          onClick={() => {
            if (pending) {
              const ks = [...keys, picked!];
              setKeys(ks);
              setPicked(undefined);
              if (step < lines.length && !(questions[ks.length] && questions[ks.length].afterLine <= step)) setStep((s) => s + 1);
              else if (step >= lines.length && ks.length >= questions.length) finish({ keys: ks });
            } else if (over) finish({ keys });
            else setStep((s) => s + 1);
          }}
        >
          Tiếp tục
        </Btn>
      )}
    </>
  );
}

