"use client";

import { Btn, IconTile, ListRow } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { ChevronRight, Layers } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { deckLine, isStarter, rememberDeck, useDefaultDeck, useGameDeck } from "./deck";
import { DeckPicker } from "./DeckPicker";
import { GAME_CATEGORIES, VOCAB_GAMES } from "./games.config";

export function GamesHub() {
  const router = useRouter();
  const asked = useSearchParams().get("deck");
  const [slug, setSlug] = useDefaultDeck(asked);
  const [picking, setPicking] = useState(false);
  const deck = useGameDeck(slug);

  useEffect(() => {
    if (asked) rememberDeck(asked);
  }, [asked]);

  const pick = (s: string) => {
    rememberDeck(s);
    setSlug(s);
    setPicking(false);
    if (asked) router.replace("/vocabulary/games");
  };

  const line = deck.isPending ? "Đang tải" : deck.isError ? "Không tải được bộ thẻ này. Hãy chọn bộ khác." : isStarter(slug) ? `${deckLine(deck.data)} có sẵn, chơi được ngay` : deckLine(deck.data);
  return (
    <>
      <PageHead back="/practice" title="Trò chơi" desc={`${VOCAB_GAMES.length} trò, vào là chơi được ngay, hoặc đổi sang bộ thẻ bạn đang học.`} />
      <div className="flex items-center flex-wrap gap-3 p-5 rounded-[20px] bg-surface border border-line-2">
        <IconTile icon={Layers} tone="amber" />
        <div className="flex flex-col gap-0.5 min-w-0 flex-1 min-w-45">
          <span className="text-base font-semibold">Chơi với: {deck.data?.title ?? "…"}</span>
          <span className="text-sm text-ink-3">{line}</span>
        </div>
        <Btn kind="sec" onClick={() => setPicking(true)}>
          Đổi bộ thẻ
        </Btn>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-5 items-start">
        {GAME_CATEGORIES.map((c) => (
          <section key={c.id} className="flex flex-col gap-1.5 p-5 rounded-[20px] bg-surface border border-line-2">
            <h2 className="font-heading tracking-[-0.01em] text-balance text-[19px] font-bold">{c.name}</h2>
            {VOCAB_GAMES.filter((g) => g.category === c.id).map((g) => (
              <ListRow
                key={g.id}
                icon={g.icon}
                tone={c.tone}
                title={g.name}
                right={<ChevronRight size={20} aria-hidden />}
                href={`/vocabulary/games/${g.id}${slug ? `?deck=${encodeURIComponent(slug)}` : ""}`}
              />
            ))}
          </section>
        ))}
      </div>
      <DeckPicker open={picking} current={slug} onClose={() => setPicking(false)} onPick={pick} />
    </>
  );
}
