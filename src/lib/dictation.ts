const norm = (w: string) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, "");
export const wordsOf = (s: string) => s.split(/\s+/).filter((w) => norm(w));

/** So câu gõ với câu gốc theo dãy con chung dài nhất. Trả về từng từ gốc đã đúng hay chưa. */
export function compare(expected: string, typed: string): boolean[] {
  const a = wordsOf(expected).map(norm);
  const b = wordsOf(typed).map(norm);
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = a.map(() => false);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      ok[i++] = true;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return ok;
}

/** Che từ theo độ khó: dễ thì hiện nửa đầu, chuẩn thì hiện chữ đầu, khó thì chỉ hiện số chữ. */
export function mask(word: string, level: "easy" | "normal" | "hard") {
  const n = level === "easy" ? Math.ceil(word.length / 2) : level === "normal" ? 1 : 0;
  let shown = 0;
  return [...word].map((c) => (!/[\p{L}\p{N}]/u.test(c) ? c : shown++ < n ? c : "_")).join(" ");
}
