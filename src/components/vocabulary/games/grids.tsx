"use client";

import { Btn, Chip } from "@/components/kit";
import { cn } from "@/lib/utils";
import type { VocabWord } from "@/types/vocabulary";
import { Check, Eye, Lightbulb } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cellsOf, crossBoard, keyBoard, lineBetween, searchBoard } from "./boards";
import { Grid, HINT, Keys, Middle, POINTS, Stage, Verdict, sayWord, useGame, useLater, useSounds, useTyping, type Level } from "./engine";
import { shuffleArray } from "./games.config";
import { LADDERS, SHORT_WORDS, ladderPath } from "./ladder";

const CELL = "flex items-center justify-center aspect-square rounded-[8px] font-semibold text-[clamp(14px,4.4vw,19px)] transition-colors min-w-0";

/* ---------- Tìm từ ẩn ---------- */
export function WordSearch() {
  const g = useGame();
  const [board] = useState(() => searchBoard(g.pool, g.level));
  const ding = useSounds();
  const later = useLater();
  const [found, setFound] = useState<number[]>([]);
  const [helped, setHelped] = useState<number[]>([]);
  const [line, setLine] = useState<number[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const from = useRef<number | null>(null);
  const [miss, setMiss] = useState(0);
  const n = board.words.length;
  const { setNote } = g;
  useEffect(() => setNote(`Tìm được ${found.length} trên ${n} từ`), [setNote, found.length, n]);
  const over = found.length === n;
  const lit = new Set(found.flatMap((k) => board.words[k].at));

  const take = (cells: number[]) => {
    const s = cells.join();
    const r = [...cells].reverse().join();
    const k = board.words.findIndex((w, i) => !found.includes(i) && (w.at.join() === s || w.at.join() === r));
    if (k < 0) {
      if (cells.length > 1) setMiss(miss + 1);
      return;
    }
    ding(true);
    g.answer(board.words[k].word, true, helped.includes(k) ? POINTS - HINT : POINTS);
    sayWord(board.words[k].word);
    const all = [...found, k];
    setFound(all);
    if (all.length === n) later(g.finish, 1400);
  };
  const cellAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    return el ? Number(el.dataset.cell) : null;
  };
  const up = (e: React.PointerEvent) => {
    const a = from.current;
    from.current = null;
    if (a == null) return;
    const b = cellAt(e) ?? line.at(-1) ?? a;
    setLine([]);
    if (b !== a) {
      setAnchor(null);
      take(lineBetween(a, b, board.size));
    } else tap(a);
  };
  // Chạm ô đầu rồi ô cuối, thay cho kéo
  const tap = (i: number) => {
    if (anchor == null || anchor === i) return setAnchor(anchor === i ? null : i);
    setAnchor(null);
    take(lineBetween(anchor, i, board.size));
  };
  const hint = () => {
    const left = board.words.map((_, i) => i).filter((i) => !found.includes(i) && !helped.includes(i));
    if (left.length) setHelped([...helped, left[0]]);
  };
  const stop = () => {
    board.words.forEach((w, i) => !found.includes(i) && g.answer(w.word, false));
    g.finish();
  };
  const tips = new Set(helped.filter((k) => !found.includes(k)).map((k) => board.words[k].at[0]));
  return (
    <Stage
      footer={
        <div className="flex gap-2.5">
          <Btn kind="sec" size={56} className="flex-1 px-3" icon={Lightbulb} disabled={over || helped.length + found.length >= n} onClick={hint}>
            Gợi ý, trừ {HINT} điểm
          </Btn>
          <Btn kind="txt" size={56} className="px-3" disabled={over} onClick={stop}>
            Kết thúc ván
          </Btn>
        </div>
      }
    >
      <Middle>
        <div
          className={cn("w-full touch-none cursor-pointer", miss > 0 && "animate-shake")}
          key={miss}
          onPointerDown={(e) => {
            const i = cellAt(e);
            if (i == null || over || e.button) return;
            from.current = i;
            setLine([i]);
            (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const i = from.current == null ? null : cellAt(e);
            if (i != null) setLine(lineBetween(from.current!, i, board.size));
          }}
          onPointerUp={up}
          onPointerLeave={up}
        >
          <Grid cols={board.size}>
            {board.cells.map((c, i) => (
              <button
                key={i}
                type="button"
                data-cell={i}
                aria-pressed={lit.has(i)}
                aria-label={`${c}, hàng ${Math.floor(i / board.size) + 1}, cột ${(i % board.size) + 1}`}
                onClick={(e) => e.detail === 0 && tap(i)}
                className={cn(CELL, line.includes(i) || anchor === i ? "bg-gold text-ink-fixed" : lit.has(i) ? "bg-brand text-on-brand" : tips.has(i) ? "bg-gold-soft text-gold-deep" : "bg-line-2 text-ink")}
              >
                {c}
              </button>
            ))}
          </Grid>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {board.words.map((w, i) => {
            const ok = found.includes(i);
            return (
              <Chip key={w.word.id} tone={ok ? "ok" : "mute"} icon={ok ? Check : undefined} className={ok ? "animate-pop" : undefined}>
                {g.level === "hard" && !ok ? w.word.meaningVi : w.word.headword}
              </Chip>
            );
          })}
        </div>
      </Middle>
    </Stage>
  );
}

/* ---------- Ô chữ từ khóa dọc ---------- */
export function KeyCross() {
  const g = useGame();
  const [board] = useState(() => keyBoard(g.pool, g.level));
  const ding = useSounds();
  const [row, setRow] = useState(0);
  const [typed, setTyped] = useState<string[]>(() => board?.rows.map(() => "") ?? []);
  const [done, setDone] = useState<Record<number, "ok" | "bad">>({});
  const [shake, setShake] = useState(0);
  const n = board?.rows.length ?? 0;
  const count = Object.keys(done).length;
  const { setNote } = g;
  useEffect(() => setNote(`Đã giải ${count} trên ${n} hàng`), [setNote, count, n]);
  const cur = board?.rows[row];
  const over = !!n && count === n;
  const full = !!cur && typed[row].length === cur.text.length;

  const type = (c: string) => cur && !done[row] && !over && !full && setTyped(typed.map((t, i) => (i === row ? t + c : t)));
  const back = () => cur && !done[row] && setTyped(typed.map((t, i) => (i === row ? t.slice(0, -1) : t)));
  const close = (how: "ok" | "bad") => {
    const all = { ...done, [row]: how };
    setDone(all);
    const left = board!.rows.findIndex((_, i) => !all[i]);
    if (left >= 0) setRow(board!.rows.findIndex((_, i) => i > row && !all[i]) >= 0 ? board!.rows.findIndex((_, i) => i > row && !all[i]) : left);
  };
  const check = () => {
    if (!cur || !full || done[row]) return;
    const ok = typed[row] === cur.text;
    ding(ok);
    if (ok) {
      g.answer(cur.word, true);
      close("ok");
    } else {
      g.answer(cur.word, false);
      setShake(shake + 1);
      setTyped(typed.map((t, i) => (i === row ? "" : t)));
    }
  };
  const reveal = () => {
    if (!cur) return;
    g.answer(cur.word, false);
    setTyped(typed.map((t, i) => (i === row ? cur.text : t)));
    close("bad");
  };
  useTyping({ letter: type, back, enter: () => (over ? g.finish() : check()) });
  if (!board || !cur) return <NoBoard />;
  return (
    <Stage
      footer={
        over ? (
          <Verdict ok title="Từ khóa đã lộ ra" word={board.key} onNext={g.finish} nextLabel="Xem kết quả" />
        ) : (
          <>
            <Keys onKey={type} onBack={back} />
            <div className="flex gap-2.5 pt-1.5">
              <Btn size={56} className="flex-1" disabled={!full} onClick={check}>
                Kiểm tra
              </Btn>
              <Btn kind="sec" size={56} icon={Eye} className="px-4" onClick={reveal}>
                Hiện đáp án
              </Btn>
            </div>
          </>
        )
      }
    >
      <Middle>
        <Grid cols={board.cols} max={38}>
          {board.rows.flatMap((r, y) =>
            Array.from({ length: board.cols }, (_, x) => {
              const i = x - r.shift;
              if (i < 0 || i >= r.text.length) return <span key={`${y}-${x}`} />;
              const key = x === board.col;
              const c = typed[y][i] ?? "";
              const here = y === row && !over;
              return (
                <button
                  key={`${y}-${x}-${here ? shake : 0}`}
                  type="button"
                  aria-label={`Hàng ${y + 1}, ô ${i + 1}${c ? `, ${c}` : ""}`}
                  onClick={() => !done[y] && setRow(y)}
                  className={cn(
                    CELL,
                    key ? "bg-brand text-on-brand" : done[y] === "ok" ? "bg-ok-soft text-ok" : done[y] === "bad" ? "bg-bad-soft text-bad" : "bg-line-2 text-ink",
                    here && !key && "bg-brand-soft text-brand",
                    here && i === typed[y].length && "ring-2 ring-gold",
                    here && shake > 0 && !typed[y] && "animate-shake",
                  )}
                >
                  {c}
                </button>
              );
            }),
          )}
        </Grid>
        {!over && (
          <div className="flex flex-col gap-1.5 w-full">
            <span className="text-sm text-ink-3">Hàng {row + 1} ngang</span>
            <p className="text-[18px] font-semibold leading-[1.5]">
              {cur.word.meaningVi}, {cur.text.length} chữ
            </p>
          </div>
        )}
      </Middle>
    </Stage>
  );
}

function NoBoard() {
  const g = useGame();
  return (
    <Stage footer={<Btn size={56} block onClick={g.finish}>Quay lại</Btn>}>
      <Middle>
        <p className="text-center text-[17px] leading-[1.6] text-ink-2">Các từ của bộ này không ghép được thành ô chữ. Hãy chọn bộ khác.</p>
      </Middle>
    </Stage>
  );
}

/* ---------- Ô chữ đan xen ---------- */
export function Crossword() {
  const g = useGame();
  const [board] = useState(() => crossBoard(g.pool, g.level));
  const ding = useSounds();
  const [sel, setSel] = useState(0);
  const [pos, setPos] = useState(0);
  const [put, setPut] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Record<number, "ok" | "bad">>({});
  const [shake, setShake] = useState(0);
  const entries = useMemo(() => board?.entries ?? [], [board]);
  const at = useMemo(() => {
    const m = new Map<string, { c: string; in: number[]; num?: number }>();
    entries.forEach((e, k) =>
      cellsOf(e).forEach((p, i) => {
        const x = m.get(p) ?? { c: e.text[i], in: [] };
        x.in.push(k);
        if (!i) x.num = e.num;
        m.set(p, x);
      }),
    );
    return m;
  }, [entries]);
  const n = entries.length;
  const count = Object.keys(done).length;
  const { setNote } = g;
  useEffect(() => setNote(`Đã giải ${count} trên ${n} từ`), [setNote, count, n]);
  const over = !!n && count === n;
  const cur = entries[sel];
  const cells = cur ? cellsOf(cur) : [];
  const fixed = (p: string) => !!at.get(p)?.in.some((k) => done[k]);

  /** Khóa các từ vừa đủ chữ và đúng, kể cả từ đi ngang qua. */
  const settle = (next: Record<string, string>, base = done) => {
    const all = { ...base };
    let ok = false;
    entries.forEach((e, k) => {
      if (all[k] || !cellsOf(e).every((p, i) => next[p] === e.text[i])) return;
      all[k] = "ok";
      ok = true;
      g.answer(e.word, true);
    });
    if (ok) ding(true);
    setDone(all);
    if (all[sel]) {
      const left = entries.findIndex((_, k) => !all[k]);
      if (left >= 0) go(left, next, all);
    }
    return ok;
  };
  const go = (k: number, letters = put, all = done) => {
    setSel(k);
    const c = cellsOf(entries[k]);
    const locked = (p: string) => !!at.get(p)?.in.some((x) => all[x]);
    const i = c.findIndex((p) => !letters[p] && !locked(p));
    setPos(Math.max(0, i));
  };
  const type = (c: string) => {
    if (!cur || over || done[sel]) return;
    let i = pos;
    while (i < cells.length && fixed(cells[i])) i++;
    if (i >= cells.length) return;
    const next = { ...put, [cells[i]]: c };
    setPut(next);
    let to = i + 1;
    while (to < cells.length && fixed(cells[to])) to++;
    const full = cells.every((p) => next[p]);
    if (settle(next)) return;
    if (full && cells.some((p, k) => next[p] !== cur.text[k])) {
      ding(false);
      g.answer(cur.word, false);
      setShake(shake + 1);
      // Giữ chữ của từ đã xong, xóa phần còn lại để làm lại
      const keep = { ...next };
      cells.forEach((p) => !fixed(p) && delete keep[p]);
      setPut(keep);
      setPos(Math.max(0, cells.findIndex((p) => !fixed(p))));
    } else setPos(Math.min(to, cells.length - 1));
  };
  const back = () => {
    if (!cur || over) return;
    let i = put[cells[pos]] && !fixed(cells[pos]) ? pos : pos - 1;
    while (i >= 0 && fixed(cells[i])) i--;
    if (i < 0) return;
    const next = { ...put };
    delete next[cells[i]];
    setPut(next);
    setPos(i);
  };
  const reveal = () => {
    if (!cur || done[sel]) return;
    g.answer(cur.word, false);
    const next = { ...put };
    cells.forEach((p, i) => (next[p] = cur.text[i]));
    setPut(next);
    settle(next, { ...done, [sel]: "bad" });
  };
  const click = (p: string) => {
    const x = at.get(p)!;
    const open = x.in.filter((k) => !done[k]);
    if (!open.length) return;
    // Chạm lại vào ô giao nhau thì đổi hướng
    const k = open.length > 1 && open.includes(sel) && cells[pos] === p ? open.find((q) => q !== sel)! : open.includes(sel) ? sel : open[0];
    setSel(k);
    setPos(cellsOf(entries[k]).indexOf(p));
  };
  useTyping({ letter: type, back, enter: () => over && g.finish() });
  if (!board || !cur) return <NoBoard />;
  return (
    <Stage
      footer={
        over ? (
          <Verdict ok title="Đã giải xong ô chữ" onNext={g.finish} nextLabel="Xem kết quả" />
        ) : (
          <Keys onKey={type} onBack={back} />
        )
      }
    >
      <Middle>
        <Grid cols={board.cols} max={42} key={shake} className={shake ? "animate-shake" : undefined}>
          {Array.from({ length: board.rows * board.cols }, (_, i) => {
            const p = `${i % board.cols},${Math.floor(i / board.cols)}`;
            const x = at.get(p);
            if (!x) return <span key={p} />;
            const state = x.in.map((k) => done[k]);
            const on = !over && cells.includes(p);
            return (
              <button
                key={p}
                type="button"
                aria-label={`Ô ${x.num ?? ""} ${put[p] ?? "trống"}`}
                onClick={() => click(p)}
                className={cn(
                  CELL,
                  "relative",
                  on ? "bg-brand text-on-brand" : state.includes("bad") ? "bg-bad-soft text-bad" : state.includes("ok") ? "bg-ok-soft text-ok" : "bg-line-2 text-ink",
                  on && cells[pos] === p && "ring-2 ring-gold",
                )}
              >
                {x.num && <span className="absolute left-1 top-0.5 text-[10px] font-semibold leading-none opacity-75">{x.num}</span>}
                {put[p] ?? ""}
              </button>
            );
          })}
        </Grid>
        {!over && (
          <div className="flex items-end gap-3 w-full">
            <div className="flex flex-col gap-1.5 min-w-0 flex-1">
              <span className="text-sm text-ink-3">
                {cur.num} {cur.down ? "dọc" : "ngang"}
              </span>
              <p className="text-[18px] font-semibold leading-[1.5]">
                {cur.word.meaningVi} ({cur.text.length} chữ)
              </p>
            </div>
            <Btn kind="txt" size={44} icon={Eye} onClick={reveal}>
              Hiện từ này
            </Btn>
          </div>
        )}
      </Middle>
    </Stage>
  );
}

/* ---------- Nấc thang từ ---------- */
const asWord = (w: string, vi: string): VocabWord => ({ id: `thang-${w}`, headword: w, meaningVi: vi, partOfSpeech: "", definitionEn: "" });
export const LADDER_COUNT = 3;

export function WordLadder() {
  const g = useGame();
  const [list] = useState(() => shuffleArray(LADDERS[g.level]).slice(0, LADDER_COUNT));
  const [k, setK] = useState(0);
  const { setNote } = g;
  useEffect(() => setNote(`Thang ${k + 1} trên ${list.length}`), [setNote, k, list.length]);
  return <Ladder key={k} level={g.level} puzzle={list[k]} onNext={() => (k + 1 < list.length ? setK(k + 1) : g.finish())} />;
}

function Ladder({ puzzle: [from, fromVi, to, toVi], onNext, level }: { puzzle: [string, string, string, string]; onNext: () => void; level: Level }) {
  const g = useGame();
  const ding = useSounds();
  const [path, setPath] = useState([from]);
  const [input, setInput] = useState("");
  const [hints, setHints] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ ok: boolean; got: number } | null>(null);
  const best = useMemo(() => ladderPath(from, to)!.length - 1, [from, to]);
  const cur = path.at(-1)!;
  const n = from.length;
  const type = (c: string) => {
    if (result) return;
    setError("");
    if (input.length < n) setInput(input + c.toLowerCase());
  };
  const back = () => {
    if (result) return;
    setError("");
    if (input) setInput(input.slice(0, -1));
    else if (path.length > 1) setPath(path.slice(0, -1));
  };
  const step = (w: string, helped = hints) => {
    const all = [...path, w];
    setInput("");
    setPath(all);
    if (w !== to) return;
    const extra = Math.max(0, all.length - 1 - best);
    // Nhờ gợi ý quá nửa số bước thì tính là chưa tự làm được
    const ok = helped <= Math.floor(best / 2);
    ding(ok);
    setResult({ ok, got: g.answer(asWord(to, `từ ${fromVi} đến ${toVi}`), ok, Math.max(20, 100 - extra * 10 - helped * HINT)) });
  };
  const check = () => {
    if (input.length < n || result) return;
    const diff = [...input].filter((c, i) => c !== cur[i]).length;
    const bad = diff !== 1 ? "Mỗi bước chỉ đổi đúng một chữ cái." : path.includes(input) ? "Bạn đã đi qua từ này rồi." : !SHORT_WORDS.has(input) ? `Không có từ “${input}” trong danh sách.` : "";
    if (!bad) return step(input);
    ding(false);
    setError(bad);
    setInput("");
  };
  const hint = () => {
    const p = ladderPath(cur, to);
    if (!p || result) return;
    setHints(hints + 1);
    setError("");
    step(p[1], hints + 1);
  };
  useTyping({ letter: type, back, enter: () => (result ? onNext() : check()) });
  const box = "flex items-center justify-center rounded-[14px] font-heading font-bold uppercase size-[clamp(38px,6.4dvh,54px)] text-[clamp(19px,3vh,24px)]";
  const rung = (w: string, cls: string, key: string, was?: string) => (
    <div key={key} className="flex gap-2 animate-pop">
      {[...w].map((c, i) => (
        <span key={i} className={cn(box, cls, was && was[i] !== c && "ring-2 ring-brand")}>
          {c}
        </span>
      ))}
    </div>
  );
  const shown = path.length > 5 ? [path[0], ...path.slice(-4)] : path;
  return (
    <Stage
      footer={
        result ? (
          <Verdict ok={result.ok} got={result.got} mute title={result.ok ? `Tới đích sau ${path.length - 1} bước` : "Tới đích nhờ gợi ý"} onNext={onNext}>
            <p className="text-[15px] leading-[1.55]">{path.length - 1 > best ? `Đường ngắn nhất: ${ladderPath(from, to)!.join(", ")}.` : path.join(", ") + "."}</p>
          </Verdict>
        ) : (
          <>
            <Keys onKey={type} onBack={back} />
            <div className="flex gap-2.5 pt-1.5">
              <Btn size={56} className="flex-1" disabled={input.length < n} onClick={check}>
                Kiểm tra
              </Btn>
              {level !== "hard" && (
                <Btn kind="sec" size={56} icon={Lightbulb} className="px-4" onClick={hint}>
                  Gợi ý, trừ {HINT}
                </Btn>
              )}
            </div>
          </>
        )
      }
    >
      <Middle className="gap-2.5">
        {shown.map((w, i) => rung(w, "bg-brand-soft text-brand", `${i}-${w}`, path[path.indexOf(w) - 1]))}
        {!result && (
          <div className={cn("flex gap-2", error && "animate-shake")}>
            {Array.from({ length: n }, (_, i) => (
              <span key={i} className={cn(box, "bg-surface border-2", error ? "border-bad" : "border-brand", input[i] ? "text-ink" : "text-line")}>
                {input[i] ?? ""}
              </span>
            ))}
          </div>
        )}
        {!result && rung(to, "bg-gold text-ink-fixed", "dich")}
        <p role="status" className={cn("text-[15px] leading-[1.5] text-center pt-1", error ? "text-bad font-semibold" : "text-ink-2")}>
          {error || `Từ ${fromVi} đến ${toVi} trong ${best} bước`}
        </p>
      </Middle>
    </Stage>
  );
}
