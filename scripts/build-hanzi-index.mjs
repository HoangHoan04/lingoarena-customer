/**
 * Dựng chỉ mục nét để nhận dạng chữ viết tay ngay trên máy người học.
 * Mỗi nét giữ 3 điểm (đầu, giữa, cuối) đã chuẩn hóa 0..255. Chạy: node scripts/build-hanzi-index.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = "node_modules/hanzi-writer-data";
const chars = [];
const bytes = [];
for (const f of readdirSync(dir)) {
  if (!/^[\u4e00-\u9fff]\.json$/.test(f)) continue;
  const { medians } = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const all = medians.flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const size = Math.max(x1 - x0, y1 - y0) || 1;
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  bytes.push(medians.length);
  for (const m of medians)
    for (const p of [m[0], m[Math.floor(m.length / 2)], m[m.length - 1]])
      // Trục y của dữ liệu gốc hướng lên, màn hình hướng xuống
      bytes.push(q((p[0] - (x0 + x1) / 2) / size + 0.5), q(0.5 - (p[1] - (y0 + y1) / 2) / size));
  chars.push(f[0]);
}
writeFileSync("public/data/hanzi-index.txt", chars.join(""));
writeFileSync("public/data/hanzi-index.bin", Buffer.from(bytes));
console.log(chars.length, "chữ", bytes.length, "byte");
