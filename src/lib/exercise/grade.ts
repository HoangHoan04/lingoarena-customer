/** Chấm tại máy để phản hồi ngay. Máy chủ chấm lại toàn bộ khi kết thúc bài. */
import type { Answer, Exercise } from "@/types/v2";

export type Verdict = {
  correct: boolean;
  /** Đáp án để hiện khi sai */
  expected?: string;
  /** Một cách nói khác cũng đúng */
  alternative?: string;
  /** Lời nhắn thêm: gõ nhầm một ký tự, nhận xét của AI... */
  note?: string;
  gradeId?: string;
  score?: number;
  skipped?: boolean;
  /** Dịch vụ chấm chưa sẵn sàng: bỏ qua câu, không tính sai */
  unavailable?: boolean;
};

const HAN = /[\u3400-\u9fff]/;
const CONTRACT: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"],
  [/\bcan not\b/g, "cannot"],
  [/\bwon't\b/g, "will not"],
  [/n't\b/g, " not"],
  [/\bi'm\b/g, "i am"],
  [/\b(you|we|they)'re\b/g, "$1 are"],
  [/\b(he|she|it|that|there|what|who|where)'s\b/g, "$1 is"],
  [/\b(i|you|we|they)'ve\b/g, "$1 have"],
  [/\b(i|you|he|she|it|we|they)'ll\b/g, "$1 will"],
];

export function normalize(text: string) {
  let s = text.normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'");
  for (const [r, t] of CONTRACT) s = s.replace(r, t);
  s = s.replace(/[^\p{L}\p{N}\p{M}'\s]/gu, " ").replace(/\s+/g, " ").trim();
  return HAN.test(s) ? s.replace(/\s/g, "") : s;
}

const MARKS: Record<string, [string, number]> = {};
["āáǎà:a", "ēéěè:e", "īíǐì:i", "ōóǒò:o", "ūúǔù:u", "ǖǘǚǜ:v"].forEach((r) => {
  const [m, b] = r.split(":");
  [...m].forEach((c, i) => (MARKS[c] = [b, i + 1]));
});

/** Đưa pinyin có dấu và pinyin số về cùng một dạng: nǐ hǎo, ni3 hao3 → ni3hao3 */
export function normalizePinyin(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/u:|ü/g, "v")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((syl) => {
      if (/\d/.test(syl)) return syl.replace(/[05]/g, "");
      let tone = "";
      const base = [...syl].map((c) => {
        const m = MARKS[c];
        if (!m) return c;
        tone = String(m[1]);
        return m[0];
      });
      return base.join("") + tone;
    })
    .join("");
}

/** Lệch tối đa một ký tự (thêm, bớt, thay hoặc đổi chỗ hai ký tự cạnh nhau). */
export function oneTypo(a: string, b: string) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const ra = a.length - i - j;
  const rb = b.length - i - j;
  if (ra <= 1 && rb <= 1) return true;
  return ra === 2 && rb === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}

export function matchText(answer: string, accepted: string[], { typo }: { typo?: boolean } = {}) {
  const a = normalize(answer);
  if (!a) return { ok: false as const };
  for (const x of accepted) if (normalize(x) === a) return { ok: true as const, match: x };
  if (!HAN.test(answer)) {
    const py = normalizePinyin(answer);
    for (const x of accepted) if (!HAN.test(x) && normalizePinyin(x) === py) return { ok: true as const, match: x };
  }
  if (typo) for (const x of accepted) if (oneTypo(normalize(x), a)) return { ok: true as const, match: x, typo: true };
  return { ok: false as const };
}

const other = (accepted: string[], match?: string) =>
  accepted.find((x) => match && normalize(x) !== normalize(match));

export function grade(ex: Exercise, answer: Answer): Verdict {
  const skipped = "skipped" in answer;
  switch (ex.type) {
    case "E01":
    case "E02":
    case "E06":
    case "E12":
    case "E14":
    case "E15":
    case "E18":
    case "E19": {
      const p = ex.payload;
      const right = p.options.find((o) => o.key === p.correctKey);
      return {
        correct: "key" in answer && answer.key === p.correctKey,
        expected: right?.text ?? right?.reading,
        skipped,
      };
    }
    case "E08": {
      const p = ex.payload;
      if (p.mode === "choice") {
        const right = p.options?.find((o) => o.key === p.correctKey);
        return {
          correct: "key" in answer && answer.key === p.correctKey,
          expected: p.prompt.text.replace(/_{2,}/, right?.text ?? ""),
          skipped,
        };
      }
      const accepted = p.acceptedAnswers ?? [];
      const m = "text" in answer ? matchText(answer.text, accepted) : { ok: false as const };
      return { correct: m.ok, expected: p.prompt.text.replace(/_{2,}/, accepted[0] ?? ""), skipped };
    }
    case "E03":
    case "E04":
    case "E17": {
      const p = ex.payload;
      const joined = "tiles" in answer ? answer.tiles.join(p.joiner) : "";
      const m = matchText(joined, p.acceptedAnswers);
      return {
        correct: m.ok,
        expected: ex.type === "E17" ? ex.payload.target : p.acceptedAnswers[0],
        alternative: m.ok ? other(p.acceptedAnswers, m.match) : undefined,
        skipped,
      };
    }
    case "E05": {
      const p = ex.payload;
      const m = "text" in answer ? matchText(answer.text, p.acceptedAnswers) : { ok: false as const };
      return {
        correct: m.ok,
        expected: p.acceptedAnswers[0],
        alternative: m.ok ? other(p.acceptedAnswers, m.match) : undefined,
        skipped,
      };
    }
    case "E07": {
      const p = ex.payload;
      const m =
        "text" in answer ? matchText(answer.text, p.acceptedAnswers, { typo: p.allowTypo }) : { ok: false as const };
      return {
        correct: m.ok,
        expected: p.acceptedAnswers[0],
        note: m.ok && m.typo ? `Gõ nhầm một ký tự. Viết đúng là: ${m.match}` : undefined,
        skipped,
      };
    }
    case "E09":
      return { correct: "mistakes" in answer && !("completed" in answer) && answer.mistakes <= 1, skipped };
    case "E13": {
      const keys = "keys" in answer ? answer.keys : [];
      const n = ex.payload.questions.filter((q, i) => q.correctKey === keys[i]).length;
      return { correct: n >= Math.ceil(ex.payload.questions.length * 0.6), skipped };
    }
    case "E16":
      return { correct: "completed" in answer && answer.completed && answer.mistakes <= 4, expected: ex.payload.char, skipped };
    default:
      return { correct: false, skipped };
  }
}

/** Chỉ ra những từ khác nhau giữa câu của người học và đáp án. */
export function diffWords(expected: string, given?: string) {
  if (!given) return expected.split(/(\s+)/).map((t) => ({ t, hot: false }));
  const cjk = HAN.test(expected);
  const seen = new Set((cjk ? [...given] : given.split(/\s+/)).map(normalize));
  return (cjk ? [...expected] : expected.split(/(\s+)/)).map((t) => ({
    t,
    hot: !!normalize(t) && !seen.has(normalize(t)),
  }));
}
