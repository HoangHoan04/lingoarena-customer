/** Tên từ loại bằng tiếng Việt. */
const POS: Record<string, string> = {
  noun: "danh từ",
  verb: "động từ",
  adjective: "tính từ",
  adverb: "trạng từ",
  phrase: "cụm từ",
  preposition: "giới từ",
  conjunction: "liên từ",
  pronoun: "đại từ",
  idiom: "thành ngữ",
  number: "số từ",
  numeral: "số từ",
  interjection: "thán từ",
  determiner: "từ hạn định",
  article: "mạo từ",
  "phrasal verb": "cụm động từ",
  collocation: "cụm từ cố định",
  modal: "động từ khuyết thiếu",
  "modal verb": "động từ khuyết thiếu",
  modal_verb: "động từ khuyết thiếu",
  auxiliary: "trợ động từ",
};
export const posVi = (p?: string | null) => (p ? POS[p.toLowerCase()] || p : "");
