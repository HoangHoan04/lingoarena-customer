"use client";

import { Bar, Btn, Empty, ErrorState, Loading, Mixed, Modal, ModalActions, Tabs } from "@/components/kit";
import { Room } from "@/components/shell";
import { clock } from "@/hooks/useCountdown";
import { useRouter } from "@/i18n/routing";
import { mapQuestionToWritingTopic } from "@/lib/skill-mappers";
import { countWords, customPrompt, draft, SCALES } from "@/lib/writingDraft";
import { questionService } from "@/services/question.service";
import { writingApi } from "@/services/v2";
import { errorMessage } from "@/components/kit";
import { useAuthStore } from "@/stores/useAuthStore";
import { useResumeStore } from "@/stores/useResumeStore";
import { useToastStore } from "@/stores/useToastStore";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FilePenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Task = {
  id: string;
  title: string;
  label: string;
  prompt: string;
  imageUrl?: string;
  minWords: number;
  minutes: number;
  examCode?: string;
  taskType?: string;
  outline: string[];
  vocab: { word: string; meaning: string; example?: string }[];
  sample: string;
};

const MIN_SUBMIT = 10;
function Desk({ t }: { t: Task }) {
  const router = useRouter();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const toast = useToastStore((s) => s.addToast);
  const { put, drop } = useResumeStore();
  const [text, setText] = useState(() => draft.get(t.id));
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [left, setLeft] = useState(t.minutes * 60);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const latest = useRef(text);
  const dirty = useRef(false);
  const tabs = [
    t.outline.length && { value: "outline", label: "Dàn ý" },
    t.vocab.length && { value: "vocab", label: "Từ vựng" },
    t.sample && { value: "sample", label: "Bài mẫu" },
  ].filter(Boolean) as { value: string; label: string }[];
  const [tab, setTab] = useState(tabs[0]?.value);
  const n = countWords(text);

  const save = () => {
    if (!dirty.current) return;
    dirty.current = false;
    draft.set(t.id, latest.current);
    put({ key: `write-${t.id}`, title: t.title, desc: `Viết, ${countWords(latest.current)} trên ${t.minWords} từ`, href: `/writing/${t.id}` });
    setSavedAt(new Date());
  };
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const a = setInterval(() => saveRef.current(), 10_000);
    const b = setInterval(() => setLeft((v) => v - 1), 1000);
    const out = () => saveRef.current();
    window.addEventListener("pagehide", out);
    return () => {
      clearInterval(a);
      clearInterval(b);
      window.removeEventListener("pagehide", out);
      out();
    };
  }, []);

  const submit = async () => {
    save();
    if (!authed) return router.push(`/login?redirect=${encodeURIComponent(`/writing/${t.id}`)}`);
    setAsk(false);
    setBusy(true);
    try {
      const s = await writingApi.submit({ language: "en", promptTitle: t.title, promptText: t.prompt, examCode: t.examCode, taskType: t.taskType, content: text.trim(), minWords: t.minWords });
      draft.clear(t.id);
      drop(`write-${t.id}`);
      router.replace(`/writing/submissions/${s.id}?from=${t.id}`);
    } catch (e) {
      toast(errorMessage(e, "Chưa nộp được bài. Bài của bạn vẫn được giữ trên máy này."), "error", 6000);
      setBusy(false);
    }
  };

  return (
    <Room
      title={t.label}
      desc={savedAt ? `Đã lưu nháp lúc ${savedAt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : text ? "Nháp lưu trên máy này" : "Tự lưu nháp mỗi 10 giây"}
      back="/writing"
      exitIcon={ArrowLeft}
      exitLabel="Về thư viện viết"
      time={left >= 0 ? clock(left) : `+${clock(-left)}`}
      timeHot={left < 60}
      foot={
        <>
          <span className="text-[15px] font-semibold whitespace-nowrap">
            {n} trên {t.minWords} từ
          </span>
          <div className="min-w-0 flex-1 min-w-30">
            <Bar value={(n / t.minWords) * 100} tone={n >= t.minWords ? "ok" : "brand"} label="Số từ đã viết" />
          </div>
          <Btn
            kind="sec"
            onClick={() => {
              dirty.current = true;
              save();
              toast("Đã lưu nháp trên máy này.", "success");
            }}
          >
            Lưu nháp
          </Btn>
          <Btn loading={busy} disabled={n < MIN_SUBMIT} onClick={() => (n < t.minWords ? setAsk(true) : void submit())}>
            Nộp bài
          </Btn>
        </>
      }
    >
      <div className="grid min-w-0 flex-1 lg:grid-cols-[2fr_3fr]">
        <div className="flex flex-col gap-5 p-5 sm:p-8 bg-surface lg:border-r border-line-2">
          <h1 className="text-xl font-bold leading-[1.5] whitespace-pre-line">{t.prompt}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {t.imageUrl && <img src={t.imageUrl} alt="Hình của đề bài" className="rounded-[16px] border border-line-2 w-full" />}
          <p className="text-base text-ink-2">Viết ít nhất {t.minWords} từ.</p>
          {tabs.length > 0 && (
            <>
              <Tabs items={tabs} value={tab!} onChange={setTab} />
              {tab === "outline" && (
                <ol className="flex flex-col gap-3">
                  {t.outline.map((x, i) => (
                    <li key={i} className="flex items-center items-start gap-3 text-base leading-[1.5]">
                      <b className="text-brand">{i + 1}</b>
                      {x}
                    </li>
                  ))}
                </ol>
              )}
              {tab === "vocab" && (
                <ul className="flex flex-col">
                  {t.vocab.map((x) => (
                    <li key={x.word} className="flex flex-col gap-0.5 py-2.5 border-b border-line-2 text-base">
                      <b>{x.word}</b>
                      <span className="text-ink-2">{x.meaning}</span>
                      {x.example && <span className="text-[15px] text-ink-3">{x.example}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {tab === "sample" && <p className="text-base leading-[1.7] whitespace-pre-line">{t.sample}</p>}
            </>
          )}
        </div>
        <div className="flex flex-col gap-3.5 p-4 sm:p-8">
          <label htmlFor="essay" className="text-[15px] font-semibold">
            Bài viết của bạn
          </label>
          <textarea
            id="essay"
            lang="en"
            spellCheck={false}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              latest.current = e.target.value;
              dirty.current = true;
            }}
            placeholder="Bắt đầu viết ở đây"
            className="w-full min-w-0 flex-1 min-h-110 p-5 sm:p-6 rounded-[20px] bg-surface border border-line text-lg leading-[1.8] text-ink"
          />
        </div>
      </div>
      <Modal open={ask} onClose={() => setAsk(false)} title="Nộp khi chưa đủ từ?">
        <p className="text-base leading-[1.6] text-ink-2">
          Bạn mới viết {n} trên {t.minWords} từ. Bài thiếu từ thường bị trừ điểm phần trả lời đề.
        </p>
        <ModalActions>
          <Btn kind="sec" onClick={() => void submit()}>
            Vẫn nộp
          </Btn>
          <Btn onClick={() => setAsk(false)}>Viết tiếp</Btn>
        </ModalActions>
      </Modal>
    </Room>
  );
}

export function WritingRoom({ id }: { id: string }) {
  const custom = id === "custom";
  const q = useQuery({
    queryKey: ["question", id],
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<Task | null> => {
      if (custom) {
        const c = customPrompt.get();
        const s = SCALES.find((x) => x.value === c?.scale);
        return c && { id, title: c.title, label: c.title, prompt: c.prompt, minWords: c.minWords, minutes: c.timeLimitMin, examCode: s?.exam, taskType: s?.task, outline: [], vocab: [], sample: "" };
      }
      const x = await questionService.getOne(id);
      const t = mapQuestionToWritingTopic(x);
      return {
        id,
        title: t.title,
        label: [x.examType?.name, x.examSection?.name || "Writing"].filter(Boolean).join(" "),
        prompt: t.prompt,
        imageUrl: t.imageUrl,
        minWords: t.minWords,
        minutes: t.timeLimitMin,
        examCode: x.examType?.code ?? undefined,
        taskType: x.examSection?.code ?? undefined,
        outline: t.outlineIdeas,
        vocab: t.suggestedVocab,
        sample: t.sampleAnswer,
      };
    },
  });
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được đề" /> : <Empty icon={FilePenLine} title="Chưa có đề nào trên máy này" action={<Btn href="/writing/new">Tự nhập đề</Btn>} />}
      </div>
    );
  return <Desk key={id} t={q.data} />;
}
