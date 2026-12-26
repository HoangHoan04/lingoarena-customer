"use client";

import { Btn, Chip, Empty, ErrorState, IconBtn, KV, ListRow, Loading, Modal, ModalActions, Segmented, TONE, useMounted } from "@/components/kit";
import { Room } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { qk } from "@/hooks/useLearn";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { uuid } from "@/lib/uuid";
import { gameApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Gamepad2, RotateCcw, Volume2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bestScore, lastDeck, rememberDeck, saveBest, useGameDeck } from "./deck";
import { DeckPicker } from "./DeckPicker";
import { gameTone, getGameById, shuffleArray, type GameDefinition, type GameStats } from "./games.config";
import GameRenderer from "./items/GameRenderer";

const HUB = "/vocabulary/games";
type Size = "10" | "20" | "all";

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

type Answer = { word: VocabWord; ok: boolean };
type Ended = { id: string; score: number; correct: number; total: number; streak: number; missed: VocabWord[]; seconds: number };

/** Trò báo từng từ thì đếm theo từ. Trò dạng lưới chỉ báo cuối ván thì suy từ độ chính xác. */
function summary(s: GameStats, answers: Answer[], seconds: number): Ended {
  const right = answers.filter((a) => a.ok).length;
  const total = Math.min(1000, Math.max(1, Math.round(s.total) || 0, right));
  let streak = 0;
  let run = 0;
  for (const a of answers) {
    run = a.ok ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  const missed = [...new Map(answers.filter((a) => !a.ok).map((a) => [a.word.id, a.word])).values()];
  const correct = answers.length ? right : Math.round((Math.min(100, s.accuracy) / 100) * total) || 0;
  return { id: uuid(), score: Math.max(0, Math.round(s.score) || 0), correct: Math.min(correct, s.total ? total : 0), total, streak, missed, seconds };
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
  const asked = useSearchParams().get("deck");
  const [slug, setSlug] = useState<string | null>(asked);
  const [picking, setPicking] = useState(false);
  const [size, setSize] = useState<Size>("20");
  const [round, setRound] = useState<{ key: number; words: VocabWord[] } | null>(null);
  const [end, setEnd] = useState<Ended | null>(null);
  const answers = useRef<Answer[]>([]);
  const [seconds, setSeconds] = useState(0);
  const elapsed = useRef(0);
  const [leaving, setLeaving] = useState(false);
  const deck = useGameDeck(slug);

  useEffect(() => {
    if (!asked) setSlug(lastDeck());
  }, [asked]);

  const playing = !!round && !end;
  useEffect(() => {
    if (!playing || leaving) return;
    const t = setInterval(() => {
      elapsed.current += 1;
      setSeconds(elapsed.current);
    }, 1000);
    return () => clearInterval(t);
  }, [playing, leaving, round?.key]);

  const start = () => {
    const all = deck.data?.words ?? [];
    setEnd(null);
    answers.current = [];
    elapsed.current = 0;
    setSeconds(0);
    setRound((r) => ({ key: (r?.key ?? 0) + 1, words: size === "all" ? all : shuffleArray(all).slice(0, Number(size)) }));
  };

  const finish = useCallback((stats: GameStats) => setEnd(summary(stats, answers.current, elapsed.current)), []);
  const answer = useCallback((word: VocabWord, ok: boolean) => {
    answers.current.push({ word, ok });
  }, []);

  const pick = (s: string) => {
    rememberDeck(s);
    setSlug(s);
    setRound(null);
    setEnd(null);
    setPicking(false);
    router.replace(`${HUB}/${game.id}?deck=${encodeURIComponent(s)}`);
  };

  if (end) return <End key={end.id} game={game} end={end} onAgain={start} />;

  if (round && deck.data) {
    return (
      <Room
        title={game.name}
        desc={deck.data.title}
        onExit={() => setLeaving(true)}
        exitLabel="Thoát trò chơi"
        time={clock(seconds)}
        actions={<IconBtn icon={RotateCcw} label="Chơi lại từ đầu" onClick={start} />}
      >
        <div className="game-tone w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 max-w-[1080px]">
          <GameRenderer key={round.key} gameId={game.id} deck={deck.data} words={round.words} onFinish={finish} onAnswer={answer} onRestart={start} />
        </div>
        <Modal open={leaving} onClose={() => setLeaving(false)} title="Thoát ván này?" width={440}>
          <p className="text-base leading-[1.6] text-ink-2">Điểm của ván đang chơi sẽ không được giữ lại.</p>
          <ModalActions>
            <Btn kind="sec" onClick={() => setLeaving(false)}>
              Chơi tiếp
            </Btn>
            <Btn
              kind="bad"
              onClick={() => {
                setLeaving(false);
                setRound(null);
              }}
            >
              Thoát
            </Btn>
          </ModalActions>
        </Modal>
      </Room>
    );
  }

  return (
    <>
      <Ready game={game} slug={slug} deck={deck.data} loading={deck.isLoading} error={deck.error} onRetry={() => void deck.refetch()} size={size} onSize={setSize} onPick={() => setPicking(true)} onStart={start} />
      <DeckPicker open={picking} current={slug} onClose={() => setPicking(false)} onPick={pick} />
    </>
  );
}

function Ready({
  game,
  slug,
  deck,
  loading,
  error,
  onRetry,
  size,
  onSize,
  onPick,
  onStart,
}: {
  game: GameDefinition;
  slug: string | null;
  deck?: VocabDeck;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  size: Size;
  onSize: (s: Size) => void;
  onPick: () => void;
  onStart: () => void;
}) {
  const Icon = game.icon;
  const authed = useAuthStore((s) => s.isAuthenticated);
  const mounted = useMounted();
  const mine = useQuery({ queryKey: ["games", "best"], queryFn: gameApi.best, enabled: authed });
  const best = authed ? (mine.data?.find((x) => x.gameId === game.id)?.best ?? 0) : mounted ? bestScore(game.id) : 0;
  const total = deck?.words?.length ?? 0;
  const few = !!deck && total < game.minWords;
  const sizes = useMemo(
    () => [
      { value: "10" as const, label: "10 từ" },
      { value: "20" as const, label: "20 từ" },
      { value: "all" as const, label: "Cả bộ" },
    ],
    [],
  );
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="px-4 pt-4">
        <IconBtn icon={ArrowLeft} label="Quay lại" href={HUB} />
      </header>
      <main className="flex flex-col items-center justify-center text-center gap-5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
        <span className={cn("flex items-center justify-center size-24 rounded-[28px]", TONE[gameTone(game)])}>
          <Icon size={46} aria-hidden />
        </span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[34px] font-extrabold leading-[1.12]">{game.name}</h1>
        <p className="text-[17px] leading-[1.6] text-ink-2">{game.rule}</p>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState error={error} onRetry={onRetry} />
        ) : (
          <div className="flex flex-col gap-5 w-full">
            {slug && deck && (
              <KV
                rows={[
                  ["Bộ thẻ", deck.title],
                  ["Số từ trong bộ", String(total)],
                  ["Kỷ lục của bạn", best ? `${best} điểm` : authed && mine.isPending ? "Đang tải" : authed && mine.isError ? "Chưa tải được" : "Chưa có"],
                ]}
              />
            )}
            {few && <p className="text-[15px] leading-[1.5] text-bad">{total ? `Trò này cần ít nhất ${game.minWords} từ. Hãy chọn bộ khác.` : "Chưa có từ nào ở đây. Hãy chọn bộ khác."}</p>}
            {deck && !few && total > 10 && <Segmented label="Số từ mỗi ván" items={sizes} value={size} onChange={onSize} />}
          </div>
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full mx-auto max-w-[480px]">
        {deck && !few && (
          <Btn size={56} block onClick={onStart}>
            Chơi
          </Btn>
        )}
        <Btn size={56} block kind={deck && !few ? "txt" : "pri"} onClick={onPick}>
          {slug ? "Đổi bộ thẻ" : "Chọn bộ thẻ để chơi"}
        </Btn>
      </footer>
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
  const line = game.id === "word-ladder" ? `Xong sau ${clock(end.seconds)}.` : `${end.correct} trên ${end.total} ${game.id === "speed-round" ? "câu" : "từ"}${end.streak > 1 ? `, chuỗi đúng dài nhất ${end.streak}` : ""}, trong ${clock(end.seconds)}.`;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
        <span className={cn("text-base font-semibold", record ? "text-gold-deep" : "text-ink-2")}>{record ? "Kỷ lục mới" : game.name}</span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[64px] font-extrabold leading-[1] tabular-nums">
          {end.score}
          <span className="sr-only"> điểm</span>
        </h1>
        <p className="text-[17px] leading-[1.6] text-ink-2">{line}</p>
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
