"use client";

import { AudioPlayer } from "@/components/media/AudioPlayer";
import { YouTube, type YouTubeHandle } from "@/components/media/YouTube";
import { AnswerInput } from "@/components/question/AnswerInput";
import { WrongList } from "@/components/question/WrongList";
import { useGroupQuiz } from "@/components/question/useGroupQuiz";
import { Area, Btn, Card, Chip, ErrorState, H2, IconBtn, Loading, Mixed, Modal, Segmented, ToggleRow } from "@/components/kit";
import { PageHead, Room, TwoCol } from "@/components/shell";
import { compare, mask, wordsOf } from "@/lib/dictation";
import { mapGroupToYoutubeVideo } from "@/lib/skill-mappers";
import { cn } from "@/lib/utils";
import { questionService } from "@/services/question.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useListenSettings } from "@/hooks/useListenSettings";
import type { Difficulty } from "@/stores/useListenStore";
import { useResumeStore } from "@/stores/useResumeStore";
import type { QuestionGroup } from "@/types/question";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Lock, Pause, Play, RotateCcw, Settings2, SkipBack, SkipForward, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { playSuccessSound, playErrorSound } from "@/lib/sound";

function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useListenSettings();
  return (
    <Modal open={open} onClose={onClose} title="Cài đặt nghe" width={460}>
      <div>
        <ToggleRow title="Tự hiện từ khi gõ đúng" checked={s.autoReveal} onChange={(autoReveal) => s.set({ autoReveal })} />
        <ToggleRow title="Hiện chú giải từ vựng" desc="Dưới mỗi câu" checked={s.showVocab} onChange={(showVocab) => s.set({ showVocab })} />
        <ToggleRow title="Tự phát lại câu 2 lần" checked={s.twice} onChange={(twice) => s.set({ twice })} />
        <ToggleRow title="Âm báo đúng, sai" checked={s.sounds} onChange={(sounds) => s.set({ sounds })} />
      </div>
      <Btn block onClick={onClose}>
        Xong
      </Btn>
    </Modal>
  );
}

const LEVELS: { value: Difficulty; label: string }[] = [
  { value: "easy", label: "Dễ" },
  { value: "normal", label: "Chuẩn" },
  { value: "hard", label: "Khó" },
];
const SPEEDS = [1, 0.75, 0.5];

function Dictation({ g }: { g: QuestionGroup }) {
  const v = useMemo(() => mapGroupToYoutubeVideo(g), [g]);
  const list = v.sentences;
  const key = `dictation-${g.id}`;
  const { put, drop } = useResumeStore();
  const conf = useListenSettings();
  const yt = useRef<YouTubeHandle>(null);
  const saved = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`la-${key}`) || "null") as { i: number; done: Record<number, boolean> } | null;
    } catch {
      return null;
    }
  }, [key]);
  const [i, setI] = useState(Math.min(saved?.i ?? 0, list.length - 1));
  const [done, setDone] = useState<Record<number, boolean>>(saved?.done ?? {});
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<boolean[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const [sp, setSp] = useState(0);
  const [set, setSet] = useState(false);
  const replays = useRef(0);
  const s = list[i];
  const words = wordsOf(s.text);
  const solved = done[i] != null;
  const count = Object.keys(done).length;

  useEffect(() => {
    localStorage.setItem(`la-${key}`, JSON.stringify({ i, done }));
    if (count >= list.length) drop(key);
    else if (count > 0) put({ key, title: `Chép chính tả: ${v.title}`, desc: `Câu ${i + 1} trên ${list.length}`, href: `/listening/${g.id}` });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, done]);

  const play = (k = i) => {
    const x = list[k];
    yt.current?.play(x.startSec, x.endSec > x.startSec ? x.endSec + 0.25 : undefined);
  };
  const go = (k: number) => {
    if (k < 0 || k >= list.length) return;
    setI(k);
    setTyped("");
    setChecked(null);
    replays.current = 0;
    play(k);
  };
  const check = (text = typed, final = true) => {
    const r = compare(s.text, text);
    const all = r.every(Boolean);
    if (all) {
      setChecked(r);
      if (!solved) setDone((d) => ({ ...d, [i]: true }));
      if (conf.sounds) playSuccessSound();
    } else if (final) {
      setChecked(r);
      if (conf.sounds) playErrorSound();
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (solved) go(i + 1);
      else if (typed.trim()) check();
    } else if (e.key === "Control") {
      e.preventDefault();
      play();
    } else if ((e.key === "<" || e.key === ">") && !typed) {
      e.preventDefault();
      go(i + (e.key === ">" ? 1 : -1));
    }
  };
  const live = conf.autoReveal && typed ? compare(s.text, typed) : null;
  const shown = checked ?? live;

  return (
    <Room
      title={v.title}
      desc={`Câu ${i + 1} trên ${list.length}`}
      back="/listening"
      exitIcon={ArrowLeft}
      exitLabel="Về thư viện nghe"
      mid={
        <div className="order-last w-full sm:order-none sm:w-65">
          <Segmented<Difficulty>
            label="Độ khó"
            value={conf.level}
            onChange={(level) => conf.set({ level })}
            items={LEVELS}
          />
        </div>
      }
      actions={<IconBtn icon={Settings2} label="Cài đặt nghe" onClick={() => setSet(true)} />}
    >
      <div className="grid items-start gap-6 p-4 sm:p-6 w-full mx-auto max-w-[1240px] lg:grid-cols-[minmax(0,20fr)_minmax(280px,11fr)]">
        <div className="flex flex-col gap-4 min-w-0">
          <YouTube
            ref={yt}
            id={v.youtubeId!}
            onState={(on) => {
              setPlaying(on);
              if (!on && conf.twice && replays.current === 0) {
                replays.current = 1;
                setTimeout(() => play(), 500);
              }
            }}
          />
          <div className="flex items-center gap-2.5">
            <IconBtn icon={SkipBack} label="Câu trước" outlined disabled={i === 0} onClick={() => go(i - 1)} />
            <Btn kind="gold" icon={playing ? Pause : count || i ? RotateCcw : Play} onClick={() => (playing ? yt.current?.toggle() : play())}>
              {playing ? "Dừng" : "Phát câu này"}
            </Btn>
            <IconBtn icon={SkipForward} label="Câu sau" outlined disabled={i + 1 >= list.length} onClick={() => go(i + 1)} />
            <div className="min-w-0 flex-1" />
            <Btn
              kind="sec"
              size={44}
              aria-label="Đổi tốc độ phát"
              onClick={() => {
                const n = (sp + 1) % SPEEDS.length;
                setSp(n);
                yt.current?.rate(SPEEDS[n]);
              }}
            >
              {String(SPEEDS[sp]).replace(".", ",")}x
            </Btn>
          </div>
          <Card className="flex flex-col gap-4">
            <Area
              label="Gõ những gì bạn nghe được"
              value={solved && !typed ? s.text : typed}
              readOnly={solved}
              rows={3}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onKeyDown={onKey}
              onChange={(e) => {
                setTyped(e.target.value);
                setChecked(null);
                if (conf.autoReveal) check(e.target.value, false);
              }}
              hint="Ctrl phát lại, Enter kiểm tra"
            />
            {(shown || conf.level === "easy") && !solved && (
              <div className="flex items-center flex-wrap gap-2" aria-live="polite">
                {words.map((w, k) => {
                  const ok = shown?.[k];
                  const bad = checked && !ok;
                  return (
                    <Chip key={k} tone={ok ? "ok" : bad ? "bad" : "mute"} icon={ok ? Check : bad ? X : undefined}>
                      {ok ? w : mask(w, conf.level)}
                    </Chip>
                  );
                })}
              </div>
            )}
            {solved && (
              <div className="flex flex-col gap-2">
                <p className="text-[17px] font-semibold leading-[1.5]">{s.text}</p>
                {s.translationVi && <p className="text-[15px] text-ink-2 leading-[1.5]">{s.translationVi}</p>}
                {conf.showVocab && !!s.keyVocab?.length && (
                  <ul className="m-0 p-0 list-none flex flex-col gap-1 text-[15px]">
                    {s.keyVocab.map((k) => (
                      <li key={k.word}>
                        <b>{k.word}</b> {k.phonetic} <span className="text-ink-2">{k.meaningVi}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.explanation && <p className="text-[15px] text-ink-2 leading-[1.55]">{s.explanation}</p>}
              </div>
            )}
            <div className="flex items-center flex-wrap justify-between gap-2.5">
              {solved ? (
                <span className={cn("flex items-center gap-2 text-[15px] font-semibold", done[i] ? "text-ok" : "text-ink-2")}>{done[i] ? "Đúng cả câu" : "Bạn đã xem đáp án"}</span>
              ) : (
                <Btn kind="txt" onClick={() => setDone((d) => ({ ...d, [i]: false }))}>
                  Hiện đáp án
                </Btn>
              )}
              {solved ? (
                i + 1 < list.length ? (
                  <Btn onClick={() => go(i + 1)}>Câu tiếp</Btn>
                ) : (
                  <Btn href="/listening">Xong, chọn bài khác</Btn>
                )
              ) : (
                <Btn disabled={!typed.trim()} onClick={() => check()}>
                  Kiểm tra
                </Btn>
              )}
            </div>
          </Card>
          {count >= list.length && (
            <Card className="bg-ok-soft border-0">
              <p className="text-[17px] font-semibold text-ok">
                Bạn đã chép xong cả video, đúng {Object.values(done).filter(Boolean).length} trên {list.length} câu.
              </p>
              <Btn
                kind="txt"
                onClick={() => {
                  setDone({});
                  go(0);
                }}
              >
                Làm lại từ đầu
              </Btn>
            </Card>
          )}
        </div>
        <Card className="flex flex-col gap-1 lg:max-h-[calc(100dvh-120px)] lg:overflow-y-auto">
          <H2>Bản chép</H2>
          {list.map((x, k) =>
            done[k] != null ? (
              <button key={x.id} type="button" onClick={() => go(k)} className={cn("flex items-center items-start gap-3 py-3 px-0 border-b border-line-2 bg-transparent text-left text-ink", k === i && "text-brand")}>
                <span className={cn("text-[13px] font-bold w-5 tabular-nums pt-0.5", done[k] ? "text-ok" : "text-ink-3")}>{k + 1}</span>
                <span className="text-[15px] leading-[1.55]">{x.text}</span>
              </button>
            ) : k === i ? (
              <div key={x.id} className="flex items-center gap-3 py-3 font-semibold text-brand">
                <span className="text-[13px] w-5 tabular-nums">{k + 1}</span>
                <span className="text-[15px]">Đang chép</span>
              </div>
            ) : null,
          )}
          {list.length - count - (solved ? 0 : 1) > 0 && (
            <div className="flex items-center gap-3 py-3 text-ink-3">
              <Lock size={16} aria-hidden />
              <span className="text-[15px]">{list.length - count - (solved ? 0 : 1)} câu chưa mở</span>
            </div>
          )}
        </Card>
      </div>
      <Settings open={set} onClose={() => setSet(false)} />
    </Room>
  );
}

function AudioQuiz({ g }: { g: QuestionGroup }) {
  const questions = g.questions ?? [];
  const quiz = useGroupQuiz(questions);
  const [seek, setSeek] = useState<{ from: number; to?: number; n: number } | null>(null);
  const segs = g.segments ?? [];
  const script = g.transcript || segs.map((s) => s.text).join("\n") || g.passageText;
  const timed = segs.some((s) => s.startSec != null && (s.endSec ?? 0) > 0);

  const Script = () => (
    <Card className="flex flex-col gap-2.5">
      <H2>Bản chép lời</H2>
      {segs.length ? (
        segs.map((s) => (
          <button key={s.id} type="button" disabled={!timed || !g.audioUrl} onClick={() => setSeek({ from: Number(s.startSec), to: Number(s.endSec) || undefined, n: Date.now() })} className="text-left bg-transparent p-0 text-ink text-base leading-[1.7] enabled:hover:bg-gold-soft rounded-[8px]">
            {s.label && <b>{s.label}: </b>}
            <Mixed>{s.text}</Mixed>
            {s.translationVi && <span className="block text-[15px] text-ink-2">{s.translationVi}</span>}
          </button>
        ))
      ) : (
        <p className="text-base leading-[1.8] whitespace-pre-line">{script || "Bài này chưa có bản chép lời."}</p>
      )}
    </Card>
  );

  if (quiz.results)
    return (
      <main className="flex flex-col gap-6 min-h-dvh bg-ground text-ink p-4 sm:p-8">
        <div className="flex flex-col gap-6 w-full mx-auto max-w-[1180px]">
          <PageHead
            back="/listening"
            title={`${quiz.right} trên ${questions.length} câu đúng`}
            desc={g.title}
            actions={
              <>
                <Btn kind="sec" onClick={quiz.reset}>
                  Làm lại
                </Btn>
                <Btn href="/listening">Bài khác</Btn>
              </>
            }
          />
          <TwoCol
            side={
              <>
                <Card>
                  <AudioPlayer url={g.audioUrl} script={script} seek={seek} compact />
                </Card>
                <Script />
              </>
            }
          >
            <WrongList questions={questions} answers={quiz.answers} results={quiz.results} />
          </TwoCol>
        </div>
      </main>
    );

  return (
    <Room
      title={g.title}
      desc={`${questions.length} câu hỏi`}
      back="/listening"
      exitIcon={ArrowLeft}
      exitLabel="Về thư viện nghe"
      foot={
        <>
          <span className="text-[15px] text-ink-2 min-w-0 flex-1">
            Đã trả lời {quiz.done} trên {questions.length}
          </span>
          <Btn loading={quiz.busy} disabled={!quiz.done} onClick={() => void quiz.submit()}>
            Nộp bài
          </Btn>
        </>
      }
    >
      <div className="grid items-start gap-5 p-4 sm:p-6 w-full mx-auto max-w-[1240px] lg:grid-cols-[minmax(300px,11fr)_minmax(0,20fr)]">
        <div className="flex flex-col gap-5 lg:sticky lg:top-24">
          <Card>
            <AudioPlayer url={g.audioUrl} script={script} />
          </Card>
          {(g.instructions || g.imageUrl) && (
            <Card className="flex flex-col gap-3">
              {g.instructions && <p className="text-base leading-[1.6]">{g.instructions}</p>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {g.imageUrl && <img src={g.imageUrl} alt="Hình của bài nghe" className="w-full rounded-[14px]" />}
            </Card>
          )}
          <Card className="hidden lg:flex items-center justify-between">
            <H2 className="text-lg">Bản chép lời</H2>
            <Chip tone="mute" icon={Lock}>
              Mở sau khi nộp
            </Chip>
          </Card>
        </div>
        <div className="flex flex-col gap-5 min-w-0">
          {questions.map((q, k) => (
            <Card key={q.id} className="flex flex-col gap-4">
              <h2 className="text-lg font-bold leading-[1.45]">
                {k + 1}. <Mixed>{q.prompt}</Mixed>
              </h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {q.imageUrl && <img src={q.imageUrl} alt="" className="rounded-[14px] max-h-72 self-start" />}
              <AnswerInput question={q} value={quiz.answers[q.id]} onChange={(a) => quiz.set(q.id, a)} />
            </Card>
          ))}
          {!questions.length && (
            <Card>
              <p className="text-base text-ink-2">Bài nghe này chưa có câu hỏi.</p>
            </Card>
          )}
        </div>
      </div>
    </Room>
  );
}

export function ListeningRoom({ id }: { id: string }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const q = useQuery({ queryKey: ["group", id], queryFn: () => questionService.getGroup(id), refetchOnWindowFocus: false });
  useEffect(() => {
    if (authed && q.data) questionService.startGroupSession(id).catch(() => undefined);
  }, [authed, id, q.data]);
  if (q.isPending) return <Loading className="min-h-dvh bg-ground" />;
  if (q.isError || !q.data)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài nghe" />
      </div>
    );
  return q.data.youtubeId ? <Dictation g={q.data} /> : <AudioQuiz g={q.data} />;
}
