import { draw } from "./art";
import { rest, type Mood, type Who } from "./motion";
import { sceneAt, trainArt } from "./scenes";
import type { Milestone } from "./milestones";

const W = 1080;
const H = 1350;

/** Nhân vật đứng yên, đặt chân ở (x, đáy). */
function figure(who: Who, mood: Mood, x: number, foot: number, k: number) {
  const ground = who === "nghe" ? 410 : 450;
  return `<g transform="translate(${x - 200 * k} ${foot - ground * k}) scale(${k})">${draw(who, rest(who, mood), `s${who}`, "truoc").s}</g>`;
}

const picture = (svg: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(url);
      ok(i);
    };
    i.onerror = () => {
      URL.revokeObjectURL(url);
      no(new Error("svg"));
    };
    i.src = url;
  });

/** Thẻ chia sẻ 1080 x 1350, vẽ ngay trên máy, không kèm tên hay thông tin tài khoản. */
export async function milestoneCard(m: Milestone): Promise<Blob> {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const head = `${css.getPropertyValue("--font-bricolage") || "sans-serif"}, sans-serif`;
  const body = `${css.getPropertyValue("--font-sans") || "sans-serif"}, sans-serif`;
  await Promise.all([document.fonts.load(`800 100px ${head}`, "0"), document.fonts.load(`600 40px ${body}`, "ả")]).catch(() => undefined);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, m.sky[0]);
  sky.addColorStop(1, m.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  g.textAlign = "center";
  g.fillStyle = m.ink;
  g.font = `800 330px ${head}`;
  g.fillText(String(m.days), W / 2, 370);
  g.font = `800 68px ${head}`;
  g.fillText("ngày học liên tục", W / 2, 470);

  const { cols, size, gap } = m.beads;
  const s = size * 2.6;
  const q = gap * 2.6;
  const rows = Math.ceil(m.days / cols);
  const x0 = (W - cols * s - (cols - 1) * q) / 2;
  for (let i = 0; i < m.days; i++) {
    const inRow = Math.floor(i / cols) === rows - 1 ? m.days - (rows - 1) * cols : cols;
    const shift = ((cols - inRow) * (s + q)) / 2;
    g.beginPath();
    g.arc(x0 + shift + (i % cols) * (s + q) + s / 2, 540 + Math.floor(i / cols) * (s + q) + s / 2, s / 2, 0, Math.PI * 2);
    g.fillStyle = "#FFB71B";
    g.fill();
  }

  const scene = sceneAt(m.scene);
  const foot = 1150;
  const k = W / 600;
  const cast = m.cast.map((c, i) => figure(c.who, c.mood, (W / (m.cast.length + 1)) * (i + 1) + (i - (m.cast.length - 1) / 2) * m.spread, foot, m.scale)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g transform="translate(0 ${foot - 118 * k}) scale(${k})">${scene.art}<rect y="110" width="600" height="60" fill="${scene.ground}"/></g><rect y="${foot + 14}" width="${W}" height="12" fill="#16213F"/><g transform="translate(40 ${foot - 62}) scale(1.75)">${m.cast.length < 2 ? trainArt(1) : ""}</g>${cast}<rect y="1210" width="${W}" height="140" fill="#16213F"/><g transform="translate(300 1246) scale(2.1)"><path d="M7 4v14a8 8 0 0 0 8 8h5" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="25" cy="26" r="4.5" fill="#FFB71B"/></g></svg>`;
  g.drawImage(await picture(svg), 0, 0);
  g.fillStyle = "#fff";
  g.textAlign = "left";
  g.font = `800 58px ${head}`;
  g.fillText("LingoArena", 390, 1301);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("png"))), "image/png"));
}
