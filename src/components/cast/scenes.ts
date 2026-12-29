/** Cảnh nền theo chặng, khung 600 x 130, đường ray ở y = 112. Chuỗi SVG để dùng chung cho màn hình và ảnh chia sẻ. */
const c = (x: number, y: number, r: number, f: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`;
const p = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const l = (d: string, s: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const r = (x: number, y: number, w: number, h: number, f: string, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const cloud = (x: number, y: number, s = 1, f = "#fff") => `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}" opacity=".85"><rect x="0" y="8" width="58" height="14" rx="7"/><circle cx="20" cy="9" r="10"/><circle cx="36" cy="7" r="13"/></g>`;
const tree = (x: number, y: number, s: number, f: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2" y="-6" width="4" height="10" fill="#7A5236"/><circle cx="0" cy="-16" r="13" fill="${f}"/><circle cx="-9" cy="-9" r="8" fill="${f}"/><circle cx="9" cy="-9" r="8" fill="${f}"/></g>`;
const palm = (x: number, y: number) => l(`M${x} ${y}q4 -22 -2 -40`, "#8A5A3A", 4) + [-1, 1].map((i) => l(`M${x - 2} ${y - 40}q${i * 14} -10 ${i * 24} 4M${x - 2} ${y - 40}q${i * 10} 0 ${i * 16} 14`, "#2F8F6B", 5)).join("");
const house = (x: number, w: number, h: number, wall: string, roof: string, lit = "#FFF1CF") =>
  r(x, 112 - h, w, h, wall) + p(`M${x - 4} ${112 - h}h${w + 8}l-7 -11h-${w - 6}z`, roof) + Array.from({ length: Math.floor(h / 22) }, (_, i) => r(x + 7, 120 - h + i * 21, 8, 11, lit, 2) + r(x + w - 15, 120 - h + i * 21, 8, 11, lit, 2)).join("");
const boat = (x: number, y: number, f: string) => p(`M${x} ${y}h38l-8 11h-22z`, "#7A4A34") + p(`M${x + 17} ${y - 3}v-30q20 12 20 30z`, f) + p(`M${x + 14} ${y - 3}v-22q-13 9 -13 22z`, "#fff", 0.9);

export type Scene = { name: string; sky: string; ground: string; art: string };
export const SCENES: Scene[] = [
  {
    name: "Đồng lúa",
    sky: "#CBE5FA",
    ground: "#7DB65A",
    art:
      c(500, 34, 20, "#FFD25E") + cloud(60, 18) + cloud(300, 10, 0.8) + p("M0 86Q90 44 190 82T400 76T600 80V130H0Z", "#9CCB8F") + p("M0 96Q150 78 300 94T600 90V130H0Z", "#A9CF62") +
      Array.from({ length: 9 }, (_, i) => l(`M${i * 70 + 10} 98q18 -5 36 0`, "#6FA347", 3)).join("") + tree(84, 98, 1, "#3F8F56") + tree(112, 100, 0.7, "#55A266") + tree(420, 96, 0.9, "#3F8F56"),
  },
  {
    name: "Phố cổ",
    sky: "#FFE2B4",
    ground: "#C9A06B",
    art:
      c(96, 40, 22, "#FF9E57", 0.8) + cloud(420, 14, 0.9, "#FFF6E6") + p("M0 90Q200 70 600 88V130H0Z", "#EBC48A") + house(150, 40, 52, "#F2C14E", "#B5503A") + house(196, 46, 70, "#F6D77A", "#9C4632") + house(248, 38, 44, "#EFA94A", "#B5503A") +
      house(292, 50, 62, "#F7CF6B", "#8D3F2E") + house(348, 40, 50, "#F2B04C", "#A84A35") + tree(128, 110, 0.9, "#4E9A63") + tree(410, 110, 1, "#4E9A63") + [170, 230, 300, 360].map((x) => c(x, 58 + (x % 40) / 4, 4, "#E4573D")).join("") + l("M150 52Q260 72 390 54", "#8D3F2E", 1.5),
  },
  {
    name: "Bờ biển",
    sky: "#BDE9F1",
    ground: "#F1DCA7",
    art:
      c(130, 32, 19, "#FFD25E") + cloud(230, 14) + cloud(470, 22, 0.8) + r(0, 62, 600, 60, "#4FB3CF") + r(0, 82, 600, 40, "#3AA0C2") + Array.from({ length: 10 }, (_, i) => l(`M${i * 62 + 12} ${74 + (i % 3) * 9}q8 -5 16 0`, "#fff", 2.5, 0.7)).join("") +
      p("M430 62q40 -34 78 0z", "#6FB08A") + boat(260, 66, "#E4573D") + boat(360, 74, "#FFB71B") + p("M0 104Q150 94 320 104T600 102V130H0Z", "#F1DCA7") + palm(60, 108) + palm(90, 112),
  },
  {
    name: "Núi đá",
    sky: "#DBE3FB",
    ground: "#7FA88B",
    art:
      cloud(40, 16) + cloud(380, 8, 0.8) + p("M20 112Q40 20 84 30Q120 38 130 112Z", "#8E9CC9") + p("M110 112Q130 44 164 48Q200 52 206 112Z", "#A5B1DA") + p("M250 112Q262 14 312 22Q352 30 362 112Z", "#8493C4") + p("M340 112Q356 50 396 50Q430 54 440 112Z", "#A5B1DA") + p("M480 112Q500 34 540 38Q584 44 596 112Z", "#8E9CC9") +
      p("M60 60q18 -14 40 2q-16 10 -40 -2zM282 50q26 -16 50 2q-22 12 -50 -2zM514 66q22 -12 44 2q-20 10 -44 -2z", "#6FA07C") + p("M0 102Q200 88 400 100T600 98V130H0Z", "#8FBF97") + tree(230, 104, 0.8, "#3F8F6B") + tree(460, 104, 0.9, "#3F8F6B"),
  },
  {
    name: "Đồi chè",
    sky: "#FDE6D8",
    ground: "#5E9C54",
    art:
      c(440, 40, 24, "#FF9E7A", 0.75) + cloud(120, 14, 0.9, "#FFF8F3") + p("M0 96Q120 34 260 84T600 60V130H0Z", "#A3C97A") + [0, 1, 2, 3].map((i) => l(`M${-10 + i * 8} ${104 - i * 9}Q120 ${50 + i * 13} 262 ${94 - i * 4}`, "#7DB05B", 4)).join("") +
      p("M200 112Q360 48 600 92V130H200Z", "#86B960") + [0, 1, 2].map((i) => l(`M240 ${108 - i}Q380 ${62 + i * 13} 600 ${98 + i * 5}`, "#5E9C54", 4)).join("") + tree(330, 72, 0.7, "#3F8F56"),
  },
  {
    name: "Thành phố đêm",
    sky: "#1D2B57",
    ground: "#33406A",
    art:
      p("M112 16a16 16 0 1 0 13 24a14 14 0 0 1 -13 -24z", "#FFE9A8") + [[40, 20], [180, 14], [250, 34], [330, 12], [420, 26], [520, 16], [570, 40]].map(([x, y]) => c(x, y, 1.8, "#fff", 0.9)).join("") +
      [[150, 34, 54], [190, 28, 78], [224, 44, 46], [274, 30, 88], [310, 48, 62], [364, 32, 74], [402, 40, 50]].map(([x, w, h], i) => r(x, 112 - h, w, h, i % 2 ? "#40528C" : "#354678", 3) + Array.from({ length: Math.floor(h / 14) * 2 }, (_, k) => r(x + 6 + (k % 2) * (w - 19), 119 - h + Math.floor(k / 2) * 13, 7, 6, (k * 7 + i) % 3 ? "#FFD25E" : "#5B6FA8", 1)).join("")).join("") + l("M289 24V8", "#E4573D", 2.5),
  },
];
export const sceneAt = (i: number) => SCENES[((i % SCENES.length) + SCENES.length) % SCENES.length];

/** Đoàn tàu nhìn ngang, đầu tàu bên phải, khung 150 x 44. */
const car = (x: number, body: string) =>
  `<rect x="${x + 1.5}" y="7" width="42" height="29" rx="6" fill="${body}" stroke="#16213F" stroke-width="3"/><rect x="${x + 3}" y="26" width="39" height="4" fill="#FFB71B"/><rect x="${x + 8}" y="13" width="11" height="9" rx="2.5" fill="#E9F3FF"/><rect x="${x + 25}" y="13" width="11" height="9" rx="2.5" fill="#E9F3FF"/>`;
export const trainArt = (cars = 2, body = "#2B417E") => {
  const n = Math.max(0, cars);
  const w = n * 46;
  const wheels = Array.from({ length: n + 1 }, (_, i) => c(i * 46 + 12, 37, 5.5, "#16213F") + c(i * 46 + 34, 37, 5.5, "#16213F") + c(i * 46 + 12, 37, 2, "#C3CADB") + c(i * 46 + 34, 37, 2, "#C3CADB")).join("");
  return (
    (n ? l(`M6 31H${w + 8}`, "#16213F", 4) : "") + Array.from({ length: n }, (_, i) => car(i * 46, body)).join("") +
    `<path d="M${w + 1.5} 13a6 6 0 0 1 6 -6H${w + 26}C${w + 42} 7 ${w + 53} 20 ${w + 54} 32a4 4 0 0 1 -4 4H${w + 1.5}Z" fill="${body}" stroke="#16213F" stroke-width="3" stroke-linejoin="round"/><rect x="${w + 3}" y="26" width="48" height="4" fill="#FFB71B"/><rect x="${w + 8}" y="13" width="11" height="9" rx="2.5" fill="#E9F3FF"/><path d="M${w + 25} 12.5h3c7 1 12 5 14 9.5h-17z" fill="#E9F3FF"/><circle cx="${w + 48}" cy="32" r="2.5" fill="#FFE9A8"/>` + wheels
  );
};
export const trainSize = (cars = 2) => ({ w: cars * 46 + 56, h: 44 });
