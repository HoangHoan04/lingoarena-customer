import type { VocabWord } from "@/types/vocabulary";
import { lettersOf, pick, type Level } from "./engine";
import { shuffleArray } from "./games.config";

const uniq = (words: VocabWord[]) => [...new Map(words.map((w) => [lettersOf(w), w])).values()];

/* ---------- Tìm từ ẩn ---------- */
export type SearchBoard = { size: number; cells: string[]; words: { word: VocabWord; at: number[] }[] };
export function searchBoard(pool: VocabWord[], level: Level): SearchBoard {
  const size = level === "hard" ? 9 : 8;
  const want = level === "hard" ? 8 : 6;
  const dirs = [
    [1, 0],
    [0, 1],
    ...(level === "easy" ? [] : [[1, 1]]),
    ...(level === "hard" ? [[-1, 0], [0, -1], [1, -1], [-1, 1]] : []),
  ];
  let best: SearchBoard | null = null;
  for (let t = 0; t < 30; t++) {
    const cells = Array<string>(size * size).fill("");
    const words: SearchBoard["words"] = [];
    // Từ nằm lọt trong từ khác thì dễ gây nhầm, nên bỏ
    const list = shuffleArray(uniq(pool)).filter((w) => lettersOf(w).length <= size);
    for (const word of list) {
      if (words.length === want) break;
      const s = lettersOf(word);
      if (words.some((x) => lettersOf(x.word).includes(s) || s.includes(lettersOf(x.word)))) continue;
      for (let k = 0; k < 120; k++) {
        const [dx, dy] = pick(dirs);
        const x = Math.floor(Math.random() * size);
        const y = Math.floor(Math.random() * size);
        const ex = x + dx * (s.length - 1);
        const ey = y + dy * (s.length - 1);
        if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
        const at = [...s].map((_, i) => (y + dy * i) * size + x + dx * i);
        if (!at.every((p, i) => !cells[p] || cells[p] === s[i])) continue;
        at.forEach((p, i) => (cells[p] = s[i]));
        words.push({ word, at });
        break;
      }
    }
    if (!best || words.length > best.words.length) best = { size, cells, words };
    if (words.length === want) break;
  }
  const b = best!;
  return { ...b, cells: b.cells.map((c) => c || pick([..."ABCDEFGHIKLMNOPRSTUVWY"])) };
}

/** Các ô trên đường thẳng từ a đến b, bắt vào hướng ngang, dọc hoặc chéo gần nhất. */
export function lineBetween(a: number, b: number, size: number): number[] {
  const [ax, ay, bx, by] = [a % size, Math.floor(a / size), b % size, Math.floor(b / size)];
  const [dx, dy] = [bx - ax, by - ay];
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  if (!n) return [a];
  const r = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const [sx, sy] = [Math.round(Math.cos(r)), Math.round(Math.sin(r))];
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = [ax + sx * i, ay + sy * i];
    if (x < 0 || y < 0 || x >= size || y >= size) break;
    out.push(y * size + x);
  }
  return out;
}

/* ---------- Ô chữ từ khóa dọc ---------- */
export type KeyBoard = { key: VocabWord; col: number; cols: number; rows: { word: VocabWord; text: string; shift: number }[] };
export function keyBoard(pool: VocabWord[], level: Level): KeyBoard | null {
  const list = uniq(pool);
  const [lo, hi] = { easy: [4, 4], normal: [4, 5], hard: [5, 7] }[level];
  const keys = shuffleArray(list).sort((a, b) => Number(inside(b)) - Number(inside(a)));
  function inside(w: VocabWord) {
    const n = lettersOf(w).length;
    return n >= lo && n <= hi;
  }
  for (const key of keys) {
    const k = lettersOf(key);
    if (k.length < 3 || k.length > 7) continue;
    for (let t = 0; t < 12; t++) {
      const used = new Set([key.id]);
      const rows: { word: VocabWord; text: string; at: number }[] = [];
      for (const c of k) {
        const word = shuffleArray(list).find((w) => !used.has(w.id) && lettersOf(w).includes(c));
        if (!word) break;
        used.add(word.id);
        const text = lettersOf(word);
        const spots = [...text].flatMap((x, i) => (x === c ? [i] : []));
        spots.sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2));
        rows.push({ word, text, at: spots[0] });
      }
      if (rows.length < k.length) break;
      const col = Math.max(...rows.map((r) => r.at));
      const cols = col + Math.max(...rows.map((r) => r.text.length - r.at));
      if (cols <= 11 || t === 11) return { key, col, cols, rows: rows.map((r) => ({ word: r.word, text: r.text, shift: col - r.at })) };
    }
  }
  return null;
}

/* ---------- Ô chữ đan xen ---------- */
export type CrossEntry = { word: VocabWord; text: string; x: number; y: number; down: boolean; num: number };
export type CrossBoard = { cols: number; rows: number; entries: CrossEntry[] };
export const cellsOf = (e: Pick<CrossEntry, "x" | "y" | "down" | "text">) => [...e.text].map((_, i) => `${e.x + (e.down ? 0 : i)},${e.y + (e.down ? i : 0)}`);

export function crossBoard(pool: VocabWord[], level: Level): CrossBoard | null {
  const want = { easy: 4, normal: 5, hard: 7 }[level];
  const MAX = 9;
  const list = uniq(pool).filter((w) => lettersOf(w).length <= MAX);
  let best: { put: Omit<CrossEntry, "num">[]; w: number; h: number; x: number; y: number } | null = null;
  for (let t = 0; t < 80; t++) {
    const grid = new Map<string, string>();
    const put: Omit<CrossEntry, "num">[] = [];
    let box = { x0: 0, y0: 0, x1: 0, y1: 0 };
    const grow = (x: number, y: number, down: boolean, n: number) => ({
      x0: Math.min(box.x0, x),
      y0: Math.min(box.y0, y),
      x1: Math.max(box.x1, down ? x : x + n - 1),
      y1: Math.max(box.y1, down ? y + n - 1 : y),
    });
    const fits = (text: string, x: number, y: number, down: boolean) => {
      const b = grow(x, y, down, text.length);
      if (b.x1 - b.x0 >= MAX || b.y1 - b.y0 >= MAX) return false;
      const [dx, dy] = down ? [0, 1] : [1, 0];
      if (grid.has(`${x - dx},${y - dy}`) || grid.has(`${x + dx * text.length},${y + dy * text.length}`)) return false;
      return [...text].every((c, i) => {
        const [cx, cy] = [x + dx * i, y + dy * i];
        const old = grid.get(`${cx},${cy}`);
        if (old) return old === c;
        return !grid.has(`${cx + dy},${cy + dx}`) && !grid.has(`${cx - dy},${cy - dx}`);
      });
    };
    const place = (word: VocabWord, x: number, y: number, down: boolean) => {
      const text = lettersOf(word);
      box = grow(x, y, down, text.length);
      put.push({ word, text, x, y, down });
      cellsOf({ x, y, down, text }).forEach((k, i) => grid.set(k, text[i]));
    };
    for (const word of shuffleArray(list)) {
      if (put.length === want) break;
      const text = lettersOf(word);
      if (!put.length) {
        place(word, 0, 0, false);
        continue;
      }
      const spots = put.flatMap((p) =>
        [...p.text].flatMap((c, i) =>
          [...text].flatMap((d, j) => {
            if (c !== d) return [];
            const [cx, cy] = p.down ? [p.x, p.y + i] : [p.x + i, p.y];
            const down = !p.down;
            const [x, y] = down ? [cx, cy - j] : [cx - j, cy];
            return fits(text, x, y, down) ? [{ x, y, down }] : [];
          }),
        ),
      );
      if (spots.length) {
        const s = pick(spots);
        place(word, s.x, s.y, s.down);
      }
    }
    const cand = { put, w: box.x1 - box.x0 + 1, h: box.y1 - box.y0 + 1, x: box.x0, y: box.y0 };
    if (!best || put.length > best.put.length || (put.length === best.put.length && cand.h + cand.w < best.h + best.w)) best = cand;
  }
  if (!best || best.put.length < 2) return null;
  const b = best;
  const moved = b.put.map((e) => ({ ...e, x: e.x - b.x, y: e.y - b.y })).sort((p, q) => p.y - q.y || p.x - q.x || Number(p.down) - Number(q.down));
  let num = 0;
  let last = "";
  const entries = moved.map((e) => {
    const at = `${e.x},${e.y}`;
    if (at !== last) num++;
    last = at;
    return { ...e, num };
  });
  return { cols: b.w, rows: b.h, entries };
}
