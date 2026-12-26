"use client";

import { Btn, Chip, Empty, ErrorState, IconBtn, KV, ListRow, Loading, Modal, ModalActions, Segmented, TONE, useMounted } from "@/components/kit";
import { Room } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { qk } from "@/hooks/useLearn";
import { hasHan } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { uuid } from "@/lib/uuid";
import { gameApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Gamepad2, RotateCcw, Timer, Volume2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bestScore, lastLevel, rememberDeck, rememberLevel, saveBest, useDefaultDeck, useGameDeck } from "./deck";
import { DeckPicker } from "./DeckPicker";
import { GameProvider, POINTS, multiplier, type GameCtx, type Level } from "./engine";
import { gameTone, getGameById, shuffleArray, type GameDefinition } from "./games.config";
import { STARTER, STARTER_WORDS, starterFor } from "./starter";
import { SETUP, poolFor, type GameSetup } from "./table";

const HUB = "/vocabulary/games";
const UNIT: Record<string, string> = { "speed-round": "câu", "word-ladder": "thang", "sentence-builder": "câu", "matching-pairs": "cặp", "memory-match": "cặp" };

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

type Answer = { word: VocabWord; ok: boolean };
type Ended = { id: string; score: number; correct: number; total: number; streak: number; missed: VocabWord[]; marks: boolean[]; seconds: number };

function summary(score: number, answers: Answer[], seconds: number): Ended {
  let streak = 0;
  let run = 0;
  for (const a of answers) {
    run = a.ok ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  const missed = [...new Map(answers.filter((a) => !a.ok).map((a) => [a.word.headword, a.word])).values()];
  return { id: uuid(), score, correct: answers.filter((a) => a.ok).length, total: answers.length, streak, missed, marks: answers.map((a) => a.ok), seconds };
}

export function GamePlay({ id }: { id: string }) {
  const game = getGameById(id);
  if (!game) {
    return (
      <Room title="Trò chơi" back={HUB}>
        <Empty icon={Gamepad2} title="Không có trò chơi này" action={<Btn href={HUB}>Xem các trò chơi</Btn>}>
          Có thể đường dẫn đã cũ.
        </Empty>
      </Room>
    );
  }
  return <Game game={game} />;
}

function Game({ game }: { game: GameDefinition }) {
  const router = useRouter();
  const setup = SETUP[game.id];
  const [slug, setSlug] = useDefaultDeck(useSearchParams().get("deck"));
  const [picking, setPicking] = useState(false);
  const mounted = useMounted();
  const [chosen, setLevel] = useState<Level | null>(null);
  const level = chosen ?? (mounted ? lastLevel() : "normal");
  const [round, setRound] = useState<{ key: number; words: VocabWord[]; pool: VocabWord[] } | null>(null);
  const [end, setEnd] = useState<Ended | null>(null);
  const deck = useGameDeck(slug);
  const words = deck.data?.words;
  const fit = useMemo(() => (words ? poolFor(setup, words, setup.english ? STARTER_WORDS : starterFor(words)) : null), [setup, words]);

  const start = () => {
    if (!fit) return;
    setEnd(null);
    setRound((r) => ({ key: (r?.key ?? 0) + 1, pool: fit.pool, words: shuffleArray(fit.pool).slice(0, setup.round(level)) }));
  };
  const pick = (s: string) => {
    rememberDeck(s);
    setSlug(s);
    setPicking(false);
    router.replace(`${HUB}/${game.id}?deck=${encodeURIComponent(s)}`);
  };

  if (end) return <End key={end.id} game={game} end={end} onAgain={start} />;
  if (round) return <Table key={round.key} game={game} setup={setup} level={level} words={round.words} pool={round.pool} onEnd={setEnd} onLeave={() => setRound(null)} />;
  return (
    <>
      <Ready
        game={game}
        setup={setup}
        deck={deck.data}
        fit={fit}
        loading={!slug || deck.isLoading}
        error={deck.error}
        onRetry={() => void deck.refetch()}
        level={level}
        onLevel={(l) => {
          setLevel(l);
          rememberLevel(l);
        }}
        onPick={() => setPicking(true)}
        onStarter={() => pick(STARTER)}
        onStart={start}
      />
      <DeckPicker open={picking} current={slug} onClose={() => setPicking(false)} onPick={pick} />
    </>
  );
}

/** Bàn chơi: đầu trang có giờ và điểm, bên dưới là trò. */
function Table({ game, setup, level, words, pool, onEnd, onLeave }: { game: GameDefinition; setup: GameSetup; level: Level; words: VocabWord[]; pool: VocabWord[]; onEnd: (e: Ended) => void; onLeave: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const [clockAt, setClock] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const live = useRef({ answers: [] as Answer[], score: 0, streak: 0, seconds: 0, done: false });

  useEffect(() => {
    if (leaving) return;
    const t = setInterval(() => setSeconds((live.current.seconds += 1)), 1000);
    return () => clearInterval(t);
  }, [leaving]);

  const add = useCallback((n: number) => {
    live.current.score = Math.max(0, live.current.score + Math.round(n));
    setScore(live.current.score);
  }, []);
  const answer = useCallback(
    (word: VocabWord, ok: boolean, points = POINTS) => {
      const s = live.current;
      if (s.done || s.answers.some((a) => a.word.id === word.id)) return 0;
      s.answers.push({ word, ok });
      s.streak = ok ? s.streak + 1 : 0;
      setStreak(s.streak);
      const got = ok ? Math.round(points * multiplier(s.streak)) : 0;
      add(got);
      return got;
    },
    [add],
  );
  const finish = useCallback(() => {
    const s = live.current;
    if (s.done) return;
    s.done = true;
    stopSpeaking();
    if (s.answers.length) onEnd(summary(s.score, s.answers, s.seconds));
    else onLeave();
  }, [onEnd, onLeave]);

  const ctx = useMemo<GameCtx>(() => ({ level, words, pool, paused: leaving, streak, score, answer, add, finish, setClock, setNote }), [level, words, pool, leaving, streak, score, answer, add, finish]);
  const View = setup.View;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="flex items-center gap-2 px-3 sm:px-4 pt-4 w-full mx-auto max-w-[680px]">
        <IconBtn icon={X} label="Thoát trò chơi" onClick={() => setLeaving(true)} />
        <div className="flex flex-col min-w-0 flex-1">
          <h1 className="text-base font-bold leading-[1.25] truncate">{game.name}</h1>
          {note && <span className="text-[13px] leading-[1.3] text-ink-3 tabular-nums truncate">{note}</span>}
        </div>
        <span className={cn("flex items-center gap-1.5 h-9 px-3 rounded-[10px] text-[15px] font-bold tabular-nums", clockAt != null && clockAt < 15 ? "bg-bad-soft text-bad" : "bg-line-2")}>
          <Timer size={16} aria-hidden />
          <span className="sr-only">Thời gian</span>
          {clock(clockAt ?? seconds)}
        </span>
        <span key={score} className={cn("flex items-center h-9 px-3 rounded-[10px] bg-gold-soft text-gold-deep text-[15px] font-bold tabular-nums", score > 0 && "animate-pop")}>
          {score}
          <span className="sr-only"> điểm</span>
        </span>
      </header>
      <GameProvider value={ctx}>
        <View />
      </GameProvider>
      <Modal open={leaving} onClose={() => setLeaving(false)} title="Thoát ván này?" width={440}>
        <p className="text-base leading-[1.6] text-ink-2">Điểm của ván đang chơi sẽ không được giữ lại.</p>
        <ModalActions>
          <Btn kind="sec" onClick={() => setLeaving(false)}>
            Chơi tiếp
          </Btn>
          <Btn kind="bad" onClick={onLeave}>
            Thoát
          </Btn>
        </ModalActions>
      </Modal>
    </div>
  );
}

const LEVELS: { value: Level; label: string }[] = [
  { value: "easy", label: "Dễ" },
  { value: "normal", label: "Vừa" },
  { value: "hard", label: "Khó" },
];

function Ready({
  game,
  setup,
  deck,
  fit,
  loading,
  error,
  onRetry,
  level,
  onLevel,
  onPick,
  onStarter,
  onStart,
}: {
  game: GameDefinition;
  setup: GameSetup;
  deck?: VocabDeck;
  fit: ReturnType<typeof poolFor> | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  level: Level;
  onLevel: (l: Level) => void;
  onPick: () => void;
  onStarter: () => void;
  onStart: () => void;
}) {
  const Icon = game.icon;
  const authed = useAuthStore((s) => s.isAuthenticated);
  const mounted = useMounted();
  const mine = useQuery({ queryKey: ["games", "best"], queryFn: gameApi.best, enabled: authed });
  const best = authed ? (mine.data?.find((x) => x.gameId === game.id)?.best ?? 0) : mounted ? bestScore(game.id) : 0;
  const size = setup.size?.(level) ?? `${Math.min(setup.round(level), fit?.pool.length ?? 0)} từ`;
  const swapped = !!fit && !fit.own && !setup.own && !!setup.min;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="px-4 pt-4">
        <IconBtn icon={ArrowLeft} label="Quay lại" href={HUB} />
      </header>
      <main className="flex flex-col items-center justify-center text-center gap-5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
        <span className={cn("flex items-center justify-center size-24 rounded-[28px] animate-pop", TONE[gameTone(game)])}>
          <Icon size={46} aria-hidden />
        </span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold leading-[1.12]">{game.name}</h1>
        <p className="text-[17px] leading-[1.6] text-ink-2 text-balance">{game.rule}</p>
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="flex flex-col items-center gap-3">
            <ErrorState error={error} onRetry={onRetry} />
            <Btn onClick={onStarter}>Chơi với bộ có sẵn</Btn>
          </div>
        ) : (
          deck &&
          fit && (
            <div className="flex flex-col gap-4 w-full">
              <KV
                rows={[
                  ["Bộ thẻ", setup.own ? "Có sẵn trong trò" : swapped ? "Từ khởi động" : deck.title],
                  ["Mỗi ván", size],
                  ["Kỷ lục của bạn", best ? `${best} điểm` : authed && mine.isPending ? "Đang tải" : authed && mine.isError ? "Chưa tải được" : "Chưa có"],
                ]}
              />
              {!setup.own && fit.added > 0 && (
                <p className="text-sm leading-[1.5] text-ink-3">
                  {swapped ? `Bộ “${deck.title}” không có từ hợp với trò này, nên ván này dùng bộ có sẵn.` : `Bộ này có ${fit.own} từ hợp với trò này, nên thêm từ của bộ có sẵn cho đủ ván.`}
                </p>
              )}
              <div className="flex flex-col gap-2">
                <Segmented label="Độ khó" items={LEVELS} value={level} onChange={onLevel} />
                <p className="text-sm leading-[1.5] text-ink-2">{setup.levels[level]}</p>
              </div>
            </div>
          )
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[480px]">
        <Btn size={56} block onClick={onStart} disabled={!fit}>
          Chơi
        </Btn>
        {!setup.own && (
          <Btn size={56} block kind="txt" onClick={onPick}>
            Đổi bộ thẻ
          </Btn>
        )}
      </footer>
    </div>
  );
}

/** Ván vừa chơi vẽ thành một tuyến: mỗi từ một trạm, trạm rỗng là từ bỏ lỡ. */
function Route({ marks }: { marks: boolean[] }) {
  const small = marks.length > 12;
  return (
    <div aria-hidden className="relative flex items-center justify-between w-full py-1">
      <span className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand" />
      {marks.map((ok, i) => (
        <span
          key={i}
          style={{ animationDelay: `${i * 45}ms` }}
          className={cn("relative rounded-full border-[3px] animate-pop [animation-fill-mode:backwards]", small ? "size-3.5" : "size-5", ok ? "bg-gold border-surface ring-2 ring-brand" : "bg-surface border-bad")}
        />
      ))}
    </div>
  );
}

function End({ game, end, onAgain }: { game: GameDefinition; end: Ended; onAgain: () => void }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const [localRecord, setLocalRecord] = useState(false);
  // Mỗi ván gửi một lần theo mã riêng, máy chủ bỏ qua lần gửi trùng nên thử lại vẫn an toàn
  const save = useQuery({
    queryKey: ["games", "result", end.id],
    queryFn: () => gameApi.finish(game.id, { clientId: end.id, score: end.score, correct: end.correct, total: end.total, durationSeconds: Math.min(7200, end.seconds) }),
    enabled: authed,
    retry: 1,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const saved = save.isSuccess;
  useEffect(() => {
    if (!saved) return;
    void qc.invalidateQueries({ queryKey: ["games", "best"] });
    void qc.invalidateQueries({ queryKey: qk.home });
  }, [saved, qc]);
  useEffect(() => {
    if (!authed && saveBest(game.id, end.score)) setLocalRecord(true);
  }, [authed, game.id, end.score]);

  const record = authed ? !!save.data?.isRecord : localRecord;
  const best = authed ? save.data?.best : null;
  const line = `${end.correct} trên ${end.total} ${UNIT[game.id] ?? "từ"}${end.streak > 1 ? `, chuỗi đúng dài nhất ${end.streak}` : ""}, trong ${clock(end.seconds)}.`;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
        <span className={cn("text-base font-semibold", record ? "text-gold-deep" : "text-ink-2")}>{record ? "Kỷ lục mới" : game.name}</span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[64px] font-extrabold leading-[1] tabular-nums animate-pop">
          {end.score}
          <span className="sr-only"> điểm</span>
        </h1>
        <p className="text-[17px] leading-[1.6] text-ink-2">{line}</p>
        {end.marks.length > 1 && end.marks.length <= 24 && <Route marks={end.marks} />}
        {!!end.missed.length && (
          <section className="w-full text-left flex flex-col gap-1.5">
            <h2 className="text-[15px] font-semibold text-ink-2">{end.missed.length === 1 ? "Từ duy nhất bạn bỏ lỡ" : `${end.missed.length} từ bạn bỏ lỡ`}</h2>
            <div className="max-h-[34dvh] overflow-y-auto">
              {end.missed.map((w) => (
                <ListRow
                  key={w.id}
                  icon={RotateCcw}
                  tone="bad"
                  title={w.headword}
                  desc={w.meaningVi}
                  right={<IconBtn icon={Volume2} label={`Nghe ${w.headword}`} onClick={() => speak(w.headword, hasHan(w.headword) ? "zh-Hans" : "en", { url: w.audioUsUrl || w.audioUkUrl || undefined })} />}
                />
              ))}
            </div>
          </section>
        )}
        {!!save.data?.xp && <Chip tone="gold">+{save.data.xp} XP</Chip>}
        {!record && !!best && <p className="text-[15px] text-ink-3">Kỷ lục của bạn: {best} điểm</p>}
        {!authed && <p className="text-[15px] text-ink-3">Đăng nhập để giữ kỷ lục và nhận XP.</p>}
        {save.isError && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-[15px] text-bad">Chưa lưu được kết quả ván này.</p>
            <Btn kind="sec" size={44} loading={save.isFetching} onClick={() => void save.refetch()}>
              Thử lưu lại
            </Btn>
          </div>
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[480px]">
        <Btn size={56} block onClick={onAgain}>
          Chơi lại
        </Btn>
        <Btn size={56} block kind="sec" href={HUB}>
          Chọn trò khác
        </Btn>
      </footer>
    </div>
  );
}
