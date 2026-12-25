/** Hình cắt ngang miệng, vẽ sơ lược theo nhóm âm: chỗ lưỡi chạm, độ mở hàm và môi tròn hay không. */
type Shape = { tongue: string; jaw?: number; round?: boolean; alt: string };

const FRONT = "M30 80 Q66 34 104 40 L120 62";
const C: [string, Shape][] = [
  ["θ ð", { tongue: "M30 78 Q70 40 112 58 L146 59", alt: "Đầu lưỡi đặt giữa hai hàm răng" }],
  ["t d n l", { tongue: "M30 80 Q70 58 104 58 L120 42", alt: "Đầu lưỡi chạm lợi trên, sau răng cửa" }],
  ["s z", { tongue: "M30 80 Q70 50 106 52 L122 50", alt: "Đầu lưỡi gần lợi trên, chừa khe hẹp" }],
  ["ʃ ʒ tʃ dʒ", { tongue: "M30 80 Q64 34 100 42 L116 56", round: true, alt: "Thân lưỡi nâng lên vòm miệng, môi hơi tròn" }],
  ["r", { tongue: "M30 80 Q70 66 96 60 Q110 52 102 42", round: true, alt: "Đầu lưỡi cong lên, không chạm vòm miệng" }],
  ["k g ŋ", { tongue: "M30 74 Q46 22 72 40 Q96 72 118 74", alt: "Cuống lưỡi chạm vòm mềm phía sau" }],
  ["p b m", { tongue: "M30 80 Q74 66 118 74", jaw: -8, alt: "Hai môi khép lại" }],
  ["f v", { tongue: "M30 80 Q74 66 116 72", jaw: -4, alt: "Răng trên chạm môi dưới" }],
  ["w", { tongue: "M30 72 Q50 36 80 56 L116 74", round: true, alt: "Môi tròn, cuống lưỡi nâng" }],
  ["j", { tongue: FRONT, alt: "Thân lưỡi nâng gần vòm miệng" }],
  ["h", { tongue: "M30 80 Q74 68 116 74", jaw: 4, alt: "Lưỡi thả lỏng, hơi thổi từ họng" }],
  ["iː ɪ ɪə eɪ aɪ ɔɪ", { tongue: FRONT, alt: "Phần trước lưỡi nâng cao, môi kéo ngang" }],
  ["e eə", { tongue: "M30 80 Q68 46 104 54 L120 68", jaw: 4, alt: "Lưỡi ở giữa, miệng mở vừa" }],
  ["æ", { tongue: "M30 84 Q70 64 106 68 L120 76", jaw: 12, alt: "Lưỡi hạ thấp phía trước, miệng mở rộng" }],
  ["ɑː ɒ ʌ aʊ", { tongue: "M30 80 Q52 62 84 80 L118 84", jaw: 14, alt: "Lưỡi hạ thấp, miệng mở rộng" }],
  ["uː ʊ ʊə əʊ oʊ", { tongue: "M30 72 Q48 34 78 54 L114 76", round: true, alt: "Cuống lưỡi nâng, môi tròn" }],
  ["ɔː", { tongue: "M30 76 Q52 48 84 70 L116 80", jaw: 8, round: true, alt: "Cuống lưỡi nâng vừa, môi tròn" }],
  ["ə ɜː", { tongue: "M30 80 Q70 54 116 72", jaw: 2, alt: "Lưỡi thả lỏng ở giữa miệng" }],
];

export function Mouth({ symbol, vowel }: { symbol: string; vowel: boolean }) {
  const s = C.find(([k]) => k.split(" ").includes(symbol))?.[1] ?? { tongue: vowel ? "M30 80 Q70 54 116 72" : "M30 80 Q74 66 116 72", alt: "Lưỡi thả lỏng" };
  const j = s.jaw ?? 0;
  const lip = s.round ? 146 : 136;
  return (
    <svg role="img" aria-label={s.alt} viewBox="0 0 170 130" width="200" height="153" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" className="flex-none">
      <path d={`M20 30 Q80 0 ${lip - 4} 36 L${lip - 4} 46`} />
      <path d={`M20 ${96 + j / 2} Q80 ${118 + j / 2} ${lip - 4} ${82 + j} L${lip - 4} ${72 + j}`} />
      <path d={s.tongue} stroke="var(--bad)" strokeWidth="10" strokeLinejoin="round" transform={`translate(0 ${j / 2})`} />
    </svg>
  );
}
