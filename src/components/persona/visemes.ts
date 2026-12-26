/**
 * Suy khẩu hình từ chữ, dùng khi giọng đọc không trả khẩu hình kèm theo (giọng của trình duyệt, tệp mp3).
 * Mã khẩu hình theo bộ 15 dáng miệng Oculus có sẵn trong mô hình.
 */
export type Viseme =
  | "Sil" | "PP" | "FF" | "TH" | "DD" | "KK" | "CH" | "SS" | "nn" | "RR" | "aa" | "E" | "I" | "O" | "U";

export type Mouth = { viseme: Viseme; /** Độ dài tương đối. */ span: number; /** Vị trí chữ trong câu. */ at: number };

/** Cụm dài đứng trước để được xét trước. */
const EN: [string, Viseme[]][] = [
  ["tion", ["CH", "nn"]], ["ough", ["O"]], ["augh", ["O"]], ["igh", ["aa", "I"]],
  ["sch", ["SS", "KK"]], ["tch", ["CH"]], ["dge", ["CH"]],
  ["th", ["TH"]], ["sh", ["CH"]], ["ch", ["CH"]], ["ph", ["FF"]], ["wh", ["U"]], ["ck", ["KK"]], ["ng", ["KK"]],
  ["ee", ["I"]], ["ea", ["I"]], ["oo", ["U"]], ["ou", ["aa", "U"]], ["ow", ["aa", "U"]], ["oa", ["O", "U"]],
  ["ai", ["E", "I"]], ["ay", ["E", "I"]], ["oi", ["O", "I"]], ["oy", ["O", "I"]], ["ew", ["U"]], ["qu", ["KK", "U"]],
  ["a", ["aa"]], ["e", ["E"]], ["i", ["I"]], ["o", ["O"]], ["u", ["aa"]], ["y", ["I"]],
  ["b", ["PP"]], ["p", ["PP"]], ["m", ["PP"]], ["f", ["FF"]], ["v", ["FF"]],
  ["t", ["DD"]], ["d", ["DD"]], ["l", ["nn"]], ["n", ["nn"]], ["k", ["KK"]], ["g", ["KK"]], ["c", ["KK"]], ["q", ["KK"]],
  ["x", ["KK", "SS"]], ["s", ["SS"]], ["z", ["SS"]], ["j", ["CH"]], ["r", ["RR"]], ["w", ["U"]], ["h", ["E"]],
];
const VOWEL = new Set<Viseme>(["aa", "E", "I", "O", "U"]);

/** Chữ Hán không cho biết âm đọc, nên lấy âm đầu và vần luân phiên: đúng nhịp từng chữ, không khẳng định đúng khẩu hình. */
const HAN_ONSET: Viseme[] = ["DD", "CH", "PP", "nn", "KK", "SS", "FF"];
const HAN_RIME: Viseme[] = ["aa", "I", "O", "E", "U"];

export function visemesOf(text: string): Mouth[] {
  const out: Mouth[] = [];
  const plain = text.normalize("NFD").replace(/đ/gi, "d");
  // NFD đổi độ dài chuỗi, nên giữ bảng về vị trí gốc để khớp với sự kiện đọc tới từ nào.
  let origin = -1;
  let i = 0;
  while (i < plain.length) {
    const ch = plain[i];
    if (/\p{M}/u.test(ch)) {
      i++;
      continue;
    }
    origin++;
    if (/\p{Script=Han}/u.test(ch)) {
      const code = ch.codePointAt(0)!;
      out.push({ viseme: HAN_ONSET[code % 7], span: 0.7, at: origin }, { viseme: HAN_RIME[(code >> 3) % 5], span: 1.6, at: origin });
      i++;
      continue;
    }
    if (/[.!?;:,\n，。！？；：、]/.test(ch)) {
      out.push({ viseme: "Sil", span: /[,;:，、；：]/.test(ch) ? 2 : 4, at: origin });
      i++;
      continue;
    }
    const rest = plain.slice(i, i + 4).toLowerCase();
    const rule = EN.find(([key]) => rest.startsWith(key));
    if (!rule) {
      if (/\d/.test(ch)) out.push({ viseme: "aa", span: 1.5, at: origin }, { viseme: "nn", span: 1, at: origin });
      else if (/\s/.test(ch)) out.push({ viseme: "Sil", span: 0.35, at: origin });
      i++;
      continue;
    }
    for (const viseme of rule[1]) out.push({ viseme, span: VOWEL.has(viseme) ? 1.3 : 0.8, at: origin });
    i += rule[0].length;
    origin += rule[0].length - 1;
  }
  return out;
}
