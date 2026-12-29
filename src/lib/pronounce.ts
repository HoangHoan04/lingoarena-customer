/** Mẹo phát âm rút từ phiên âm: vị trí trọng âm và các âm người Việt hay đọc sai. */
export type SoundTip = { sound: string; text: string };

const clean = (ipa: string) => ipa.replace(/[/[\]().\s]/g, "").replace(/g/g, "ɡ");
const VOWEL = /(?:[eaɔəo][ɪʊ]|[ɪeʊ]ə|[iuɑɔɜ]ː|[iɪeɛæʌɑɒɔʊuəɜɚɝao])/g;
const CONS = "pbtdkɡfvθðszʃʒhmnŋlrjw";

/** Trọng âm chính rơi vào âm tiết thứ mấy. null khi từ một âm tiết, là cụm từ, hoặc không ghi rõ. */
export function stressOf(ipa?: string | null): number | null {
  const raw = (ipa ?? "").replace(/^[/[\s]+|[/\]\s]+$/g, "");
  if (!raw.includes("ˈ") || /\s/.test(raw) || raw.split("ˈ").length > 2) return null;
  const s = clean(raw);
  // Ba nguyên âm liền nhau thì mỗi từ điển đếm một kiểu, nên không nói
  if (/[aeɔ][ɪʊ]ə|əʊə/.test(s)) return null;
  const [before, after] = s.split("ˈ");
  const n = (x: string) => x.match(VOWEL)?.length ?? 0;
  if (n(before) + n(after) < 2) return null;
  return n(before) + 1;
}

const RULES: [RegExp, string, string][] = [
  [/θ/, "θ", "Đặt đầu lưỡi chạm nhẹ răng cửa trên rồi thổi hơi ra. Người Việt hay đọc thành “th” trong “thư”, nghe gần như /t/."],
  [/ð/, "ð", "Đặt lưỡi như âm /θ/ nhưng rung cổ họng. Người Việt hay đọc thành “đ” hoặc “d”."],
  [/ʒ/, "ʒ", "Tròn môi như âm /ʃ/ nhưng rung cổ họng. Tiếng Việt không có âm này nên hay bị đọc thành “gi”."],
  [/dʒ/, "dʒ", "Bật hơi từ vị trí của /d/ và rung cổ họng. Người Việt hay đọc nhẹ thành “gi”."],
  [/tʃ/, "tʃ", "Tròn môi và bật hơi mạnh hơn “ch” của tiếng Việt."],
  [/ʃ/, "ʃ", "Tròn môi, đẩy hơi ra dài. Người Việt hay đọc thành /s/."],
  [/æ/, "æ", "Mở miệng rộng, âm nằm giữa “a” và “e”. Đọc hẳn thành “e” thì dễ nhầm sang từ khác, như bad và bed."],
  [/iː/, "iː", "Kéo dài và hơi mỉm cười. Đọc ngắn thì dễ nhầm với /ɪ/, như sheep và ship."],
];

export function tipsOf(ipa?: string | null, max = 3): SoundTip[] {
  const raw = ipa ?? "";
  if (!raw.trim()) return [];
  const s = clean(raw).replace(/[ˈˌ]/g, "");
  const out: SoundTip[] = [];
  const end = s.match(new RegExp(`(?:tʃ|dʒ|[${CONS}])+$`))?.[0] ?? "";
  const units = end.match(/tʃ|dʒ|./g) ?? [];
  for (const [re, sound, text] of RULES) {
    // /tʃ/, /dʒ/ chứa ký hiệu của /ʃ/, /ʒ/
    const t = sound === "ʃ" ? s.replace(/tʃ/g, "") : sound === "ʒ" ? s.replace(/dʒ/g, "") : s;
    if (re.test(t)) out.push({ sound: `/${sound}/`, text });
  }
  if (units.length > 1 && !/^[lr][mn]$/.test(end)) out.unshift({ sound: `cuối từ: /${end}/`, text: `Từ này kết thúc bằng ${units.length} phụ âm liền nhau. Tiếng Việt không có cụm như vậy nên hay bị bỏ bớt, hãy đọc đủ cả ${units.length} âm.` });
  else if (units.length === 1 && !"mnŋptkrjwh".includes(end)) out.unshift({ sound: `cuối từ: /${end}/`, text: `Đừng bỏ âm /${end}/ ở cuối. Tiếng Việt không có âm cuối này nên người Việt hay nuốt mất, làm người nghe hiểu sang từ khác.` });
  if (/^s[ptkmnlwf]/.test(s)) out.push({ sound: `đầu từ: /${s.match(/^s[ptkmnlwf]r?/)![0]}/`, text: "Đọc liền các phụ âm đầu, không chèn thêm “ờ” vào giữa." });
  return out.slice(0, max);
}
