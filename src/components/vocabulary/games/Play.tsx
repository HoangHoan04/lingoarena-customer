"use client";

import { Btn, Empty, ErrorState, IconBtn, KV, Loading, Modal, ModalActions, Segmented, TONE } from "@/components/kit";
import { Room } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { ArrowLeft, Gamepad2, RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bestScore, lastDeck, rememberDeck, saveBest, useGameDeck } from "./deck";
import { DeckPicker } from "./DeckPicker";
import { gameTone, getGameById, shuffleArray, type GameDefinition, type GameStats } from "./games.config";
import GameRenderer from "./items/GameRenderer";

const HUB = "/vocabulary/games";
type Size = "10" | "20" | "all";

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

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
  const [end, setEnd] = useState<(GameStats & { seconds: number; record: boolean }) | null>(null);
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
    elapsed.current = 0;
    setSeconds(0);
    setRound((r) => ({ key: (r?.key ?? 0) + 1, words: size === "all" ? all : shuffleArray(all).slice(0, Number(size)) }));
  };

  const finish = useCallback(
    (s: GameStats) => {
      setEnd({ ...s, seconds: elapsed.current, record: saveBest(game.id, s.score) });
    },
    [game.id],
  );

  const pick = (s: string) => {
    rememberDeck(s);
    setSlug(s);
    setRound(null);
    setEnd(null);
    setPicking(false);
    router.replace(`${HUB}/${game.id}?deck=${encodeURIComponent(s)}`);
  };

  if (end) return <End game={game} end={end} onAgain={start} />;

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
          <GameRenderer key={round.key} gameId={game.id} deck={deck.data} words={round.words} onFinish={finish} onRestart={start} />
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
  const [best, setBest] = useState(0);
  useEffect(() => setBest(bestScore(game.id)), [game.id]);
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
                  ["Kỷ lục của bạn", best ? `${best} điểm` : "Chưa có"],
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

function End({ game, end, onAgain }: { game: GameDefinition; end: GameStats & { seconds: number; record: boolean }; onAgain: () => void }) {
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6 w-full mx-auto max-w-[480px]">
        <span className={cn("text-base font-semibold", end.record ? "text-gold-deep" : "text-ink-2")}>{end.record ? "Kỷ lục mới" : game.name}</span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[64px] font-extrabold leading-[1] tabular-nums">
          {end.score}
          <span className="sr-only"> điểm</span>
        </h1>
        <p className="text-[17px] leading-[1.6] text-ink-2">Điểm của bạn sau {clock(end.seconds)}.</p>
        <div className="w-full">
          <KV
            rows={[
              ["Độ chính xác", `${Math.round(end.accuracy)}%`],
              ["Kỷ lục trên máy này", `${bestScore(game.id)} điểm`],
            ]}
          />
        </div>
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
