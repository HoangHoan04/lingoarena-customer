export type Pt = [number, number];
type Index = { char: string; at: number; n: number }[];
let cache: Promise<{ idx: Index; data: Uint8Array }> | null = null;

function load() {
  cache ??= Promise.all([
    fetch("/data/hanzi-index.txt").then((r) => r.text()),
    fetch("/data/hanzi-index.bin").then((r) => r.arrayBuffer()),
  ]).then(([t, b]) => {
    const data = new Uint8Array(b);
    let o = 0;
    const idx = [...t].map((char) => {
      const n = data[o];
      const at = o + 1;
      o = at + n * 6;
      return { char, at, n };
    });
    return { idx, data };
  });
  cache.catch(() => (cache = null));
  return cache;
}

/** So nét vẽ tay với chỉ mục, chạy hoàn toàn trên máy. Trả về các chữ giống nhất. */
export async function matchStrokes(strokes: Pt[][], take = 8): Promise<string[]> {
  const { idx, data } = await load();
  const all = strokes.flat();
  if (!all.length) return [];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const size = Math.max(x1 - x0, y1 - y0) || 1;
  const mine = strokes.map((s) => {
    // Điểm giữa tính theo độ dài nét, không theo số mẫu
    let len = 0;
    const cum = s.map((p, i) => (len += i ? Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0));
    const mid = s[Math.max(0, cum.findIndex((c) => c >= len / 2))];
    return [s[0], mid, s[s.length - 1]].flatMap((p) => [((p[0] - (x0 + x1) / 2) / size + 0.5) * 255, ((p[1] - (y0 + y1) / 2) / size + 0.5) * 255]);
  });
  const cost = (a: number[], at: number) => {
    let d = 0;
    for (let k = 0; k < 6; k += 2) d += Math.hypot(a[k] - data[at + k], a[k + 1] - data[at + k + 1]);
    return d;
  };
  const n = mine.length;
  const top: { char: string; d: number }[] = [];
  for (const e of idx) {
    const gap = Math.abs(e.n - n);
    if (gap > 1) continue;
    let d = 0;
    // Cho phép lệch thứ tự một nét liền kề và thừa, thiếu một nét
    for (let i = 0; i < n; i++) {
      let best = Infinity;
      for (let j = Math.max(0, i - 1); j <= Math.min(e.n - 1, i + 1); j++) best = Math.min(best, cost(mine[i], e.at + j * 6) + (j === i ? 0 : 25));
      d += best;
    }
    d = d / n + gap * 45;
    top.push({ char: e.char, d });
  }
  return top.sort((a, b) => a.d - b.d).slice(0, take).map((t) => t.char);
}
