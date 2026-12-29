/* eslint-disable */
/* Sáu nhân vật 2D của LingoArena, vẽ bằng mã. Mọi tư thế là một bộ số nên chuyển động được mượt.
   Bản gốc cùng bản SVG tĩnh nằm trong thư mục nhân vật của dự án. */
/* Bộ hình sáu nhân vật LingoArena. draw(tên, tư thế, tiền tố id, góc) trả về { s: chuỗi svg bên trong, j: thuộc tính động } */
const n = (x) => Math.round(x * 10) / 10;
const Z = {
  y: 0,
  sx: 1,
  sy: 1,
  rot: 0,
  hr: 0,
  hx: 0,
  hy: 0,
  turn: 0,
  lx: 0,
  ly: 0,
  earL: 0,
  earR: 0,
  aLx: 0,
  aLy: 0,
  aLb: 0,
  aRx: 0,
  aRy: 0,
  aRb: 0,
  legL: 0,
  legR: 0,
  tail: 0,
  tag: 0,
  eye: 1,
  arc: 1,
  by: 0,
  br: 0,
  mw: 14,
  mc: 7,
  mo: 0,
  blush: 0.5,
  tear: 0,
  sweat: 0,
  zz: 0,
  think: 0,
  flag: 0,
  conf: 0,
  t: 0,
  bare: 0,
};
/* tám trạng thái, phần khuôn mặt dùng chung cho cả sáu nhân vật */
const FACE = {
  dung: {},
  vui: { arc: 1, eye: 0, mw: 20, mc: 9, mo: 11, by: -5, blush: 1 },
  buon: { eye: 0.8, by: -2, br: 16, mw: 12, mc: -8, mo: 0, ly: 4, tear: 1, blush: 0.2 },
  nghi: { eye: 0.95, lx: 5, ly: -5, by: -5, br: -3, mw: 7, mc: -2, mo: 0, hr: 5, think: 1 },
  noi: { mw: 13, mc: 5, mo: 9, by: -3 },
  mung: { arc: 1, eye: 0, mw: 23, mc: 9, mo: 17, by: -9, blush: 1, conf: 1 },
  covu: { eye: 1.12, mw: 18, mc: 7, mo: 13, by: -7, br: -9, blush: 0.8, flag: 1 },
  ngu: { eye: 0, arc: -1, mw: 6, mc: 3, mo: 3, by: 4, hr: 8, zz: 1, blush: 0.6 },
};
/* nét riêng: cùng một trạng thái nhưng mỗi người biểu lộ khác nhau */
const TRAIT = {
  nghe: (f) => f,
  mai: (f) => ({ ...f, mw: (f.mw ?? 14) * 0.85, mo: (f.mo ?? 0) * 0.7, by: (f.by ?? 0) * 0.6 }),
  bin: (f) => ({ ...f, mw: (f.mw ?? 14) * 1.08, mo: (f.mo ?? 0) * 1.1 }),
  khoa: (f) => ({ ...f, br: (f.br ?? 0) + 7, mc: (f.mc ?? 7) * 0.8, mw: (f.mw ?? 14) * 0.95 }),
  sau: (f) => ({ ...f, mw: (f.mw ?? 14) * 1.05, by: (f.by ?? 0) * 0.7 }),
  my: (f) => ({
    ...f,
    eye: f.eye === 0 ? 0 : (f.eye ?? 1) * 0.86,
    mc: f.mo ? f.mc : (f.mc ?? 7) * 0.45,
    mo: (f.mo ?? 0) * 0.75,
    br: (f.br ?? 0) * 0.6 - 3,
    by: (f.by ?? 0) * 0.5,
  }),
};
const STATES = [
  ["dung", "Đứng yên"],
  ["vui", "Vui"],
  ["buon", "Buồn"],
  ["nghi", "Suy nghĩ"],
  ["noi", "Nói"],
  ["mung", "Ăn mừng"],
  ["covu", "Cổ vũ"],
  ["ngu", "Ngủ"],
];
function draw(name, pose, u, view) {
  const p = Object.assign({}, Z, pose),
    j = {};
  const J = (k, a) => {
    j[k] = a;
    return (
      ` data-j="${k}"` +
      Object.keys(a)
        .map((q) => ` ${q}="${a[q]}"`)
        .join("")
    );
  };
  const tr = (x, y, r, cx, cy, sx, sy) =>
    `translate(${n(x)} ${n(y)}) rotate(${n(r)} ${cx || 0} ${cy || 0})` +
    (sx !== undefined ? ` scale(${Math.round(sx * 1000) / 1000} ${Math.round(sy * 1000) / 1000})` : "");
  const P = (d, f, l, w, x) =>
    `<path d="${d}" fill="${f || "none"}"${l ? ` stroke="${l}" stroke-width="${w || 4}" stroke-linecap="round" stroke-linejoin="round"` : ""}${x || ""}></path>`;
  const El = (x, y, a, b, f, x2) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${x2 || ""}></ellipse>`;
  /* khối có mảng bóng cắt theo viền */
  const form = (k, d, f, l, inner, w) =>
    `<clipPath id="${u}${k}"><path d="${d}"></path></clipPath>${P(d, f)}<g clip-path="url(#${u}${k})">${inner || ""}</g>${P(d, "none", l, w || 4)}`;
  /* tay, chân: ống cong; f là phần ống được tô (tay áo) */
  const curve = (x0, y0, x1, y1, b, f) => {
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      dx = x1 - x0,
      dy = y1 - y0,
      q = Math.hypot(dx, dy) || 1,
      cx = mx - (dy / q) * b,
      cy = my + (dx / q) * b;
    f = f || 1;
    const ax = x0 + (cx - x0) * f,
      ay = y0 + (cy - y0) * f,
      bx = cx + (x1 - cx) * f,
      by = cy + (y1 - cy) * f;
    return `M${n(x0)} ${n(y0)}Q${n(ax)} ${n(ay)} ${n(ax + (bx - ax) * f)} ${n(ay + (by - ay) * f)}`;
  };
  const tube = (k, x0, y0, x1, y1, b, w, c, l, f, cap) => {
    const d = curve(x0, y0, x1, y1, b, f);
    return `<path${J(k + "o", { d })} fill="none" stroke="${l}" stroke-width="${w + 7}" stroke-linecap="${cap || "round"}"></path><path${J(k + "i", { d })} fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap || "round"}"></path>`;
  };
  const ang = (x0, y0, x1, y1, b) => {
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      dx = x1 - x0,
      dy = y1 - y0,
      q = Math.hypot(dx, dy) || 1;
    return (Math.atan2(y1 - (my + (dx / q) * b), x1 - (mx - (dy / q) * b)) * 180) / Math.PI - 90;
  };
  /* khuôn mặt: mọi thứ là số nên chuyển mượt từ nét này sang nét kia */
  function face(o) {
    const L = o.L,
      ink = o.ink || L,
      tx = p.turn * (o.ts || 10),
      op = Math.max(0, Math.min(1, (p.eye - 0.12) * 8));
    let s = "";
    s += `<g${J("ft", { transform: `translate(${n(tx)} 0)` })}>`;
    s += `<g${J("bl", { opacity: n(p.blush) })}>${(o.one ? [1] : [-1, 1]).map((i) => El(i * o.bx + (o.one ? o.ox || 0 : 0), o.byy, o.br || 11, (o.br || 11) * 0.62, o.blush || "#F08A7E", ' opacity=".75"')).join("")}</g>`;
    (o.one ? [1] : [-1, 1]).forEach((i) => {
      const k = i < 0 ? "L" : "R",
        x = o.one ? o.ex : i * o.ex,
        fx = 1 - Math.max(0, p.turn * i) * 0.18;
      s +=
        `<g${J("e" + k, { transform: `translate(${n(x + p.lx)} ${n(o.ey + p.ly)}) scale(${n(fx * 100) / 100} ${n(Math.max(0.05, p.eye) * 100) / 100})`, opacity: n(op) })}>` +
        (o.white ? El(0, 0, o.rx * 1.55, o.ry * 1.4, "#fff", ` stroke="${L}" stroke-width="3"`) : "") +
        El(0, 0, o.rx, o.ry, ink) +
        El(-o.rx * 0.28, -o.ry * 0.38, o.rx * 0.36, o.ry * 0.3, "#fff") +
        El(o.rx * 0.34, o.ry * 0.4, o.rx * 0.18, o.ry * 0.15, "#fff", ' opacity=".8"') +
        (o.lash
          ? P(`M${-o.rx * 1.1} ${-o.ry * 0.75}Q0 ${-o.ry * 1.5} ${o.rx * 1.15} ${-o.ry * 0.7}`, "none", ink, 3) +
            P(
              o.one || i > 0 ? `M${o.rx * 0.95} ${-o.ry * 0.8}l${o.lash} ${-o.lash * 0.7}` : `M${-o.rx * 0.95} ${-o.ry * 0.8}l${-o.lash} ${-o.lash * 0.7}`,
              "none",
              ink,
              3,
            )
          : "") +
        `</g>`;
      const a = o.rx * 1.35,
        h = o.ry * 0.95 * p.arc;
      s += `<path${J("a" + k, { d: `M${n(x - a)} ${n(o.ey + h * 0.45)}Q${n(x)} ${n(o.ey - h * 1.15)} ${n(x + a)} ${n(o.ey + h * 0.45)}`, opacity: n(1 - op) })} fill="none" stroke="${ink}" stroke-width="${o.sw || 4.5}" stroke-linecap="round"></path>`;
      const bw = o.bw || 12,
        q = i * (o.brow || 0);
      if (!o.nobrow)
        s += `<g${J("b" + k, { transform: `translate(${n(x + p.lx * 0.4)} ${n(o.ey - o.bh + p.by)}) rotate(${n(i * (p.br + (o.brow || 0)))})` })}>${P(o.bd || `M${-bw} 2Q0 -5 ${bw} 2`, "none", o.bc || L, o.bs || 5)}</g>`;
    });
    s += o.pre || "";
    /* miệng */
    const w = p.mw * (o.ms || 1),
      c = p.mc * (o.ms || 1),
      q = p.mo * (o.ms || 1),
      up = c * (1 - Math.min(1, q / 16) * 0.85),
      lo = c * 1.05 + q * 1.75,
      ey = -c * 0.4,
      H = o.half;
    const d = H
      ? `M${n(-w * 0.9)} ${n(ey)}Q${n(-w * 0.2)} ${n(up * 1.1)} 0 ${n(up * 0.4)}L0 ${n(q * 0.9 + up * 0.4)}Q${n(-w * 0.4)} ${n(lo)} ${n(-w * 0.9)} ${n(ey)}Z`
      : `M${n(-w)} ${n(ey)}C${n(-w * 0.5)} ${n(up * 1.2)} ${n(w * 0.5)} ${n(up * 1.2)} ${n(w)} ${n(ey)}C${n(w * 0.82)} ${n(lo * 1.05)} ${n(-w * 0.82)} ${n(lo * 1.05)} ${n(-w)} ${n(ey)}Z`;
    const vis = n(Math.min(1, q / 4) * 10) / 10;
    s += `<g transform="translate(${o.mx || 0} ${o.my})"><clipPath id="${u}m"><path${J("mc", { d })}></path></clipPath><path${J("mf", { d, opacity: vis })} fill="#6B1F33"></path><g clip-path="url(#${u}m)"><g${J("mt", { opacity: vis })}><ellipse${J("to", { cy: n(lo * 0.92), rx: n(w * 0.6), ry: n(Math.max(1, q * 0.55)) })} cx="0" fill="#EE7F80"></ellipse><rect${J("te", { height: n(Math.max(0, Math.min(7, q * 0.42))), y: n(up - 3) })} x="-30" width="60" fill="#fff"></rect>${o.gap ? `<rect${J("gp", { height: n(Math.max(0, Math.min(7.5, q * 0.45))), y: n(up - 3) })} x="1" width="7" fill="#6B1F33"></rect>` : ""}</g></g><path${J("ml", { d })} fill="none" stroke="${o.ml || L}" stroke-width="${o.mlw || 4}" stroke-linejoin="round" stroke-linecap="round"></path></g>`;
    const ty = o.ey + o.ry + 6;
    s += `<g${J("tr", { opacity: n(p.tear), transform: `translate(${n(o.ex + (o.one ? 0 : 4))} ${n(ty + p.tear * 8)})` })}>${P("M0 -9C5 -2 7 2 7 6A7 7 0 0 1 -7 6C-7 2 -5 -2 0 -9Z", "#7CC4F2", "#3E86B8", 2.5)}</g>`;
    s += "</g>";
    return s;
  }
  /* ký hiệu quanh đầu, gốc ở (x,y) */
  function fx(x, y) {
    const T = p.t;
    let s = "";
    if (p.bare) {
      x = 0;
      y = 0;
      if (name === "nghe") {
        p.bx = 92;
        p.byy = -150;
      }
      if (name === "sau" || name === "bin") {
        p.bx = 88;
        p.byy = -138;
      }
    }
    s +=
      `<g${J("zz", { opacity: n(p.zz) })}>` +
      [0, 1, 2]
        .map((i) => {
          const f = (T * 0.45 + i / 3) % 1;
          return `<g${J("z" + i, { transform: `translate(${n(x + 8 + f * 44)} ${n(y + 16 - f * 66)}) scale(${n((0.45 + f * 0.75) * 100) / 100})`, opacity: n(Math.sin(f * Math.PI) * 10) / 10 })}>${P("M-10 -11H10L-10 11H10", "none", "#5B3FA8", 6)}</g>`;
        })
        .join("") +
      "</g>";
    s +=
      `<g${J("tk", { opacity: n(p.think), transform: `translate(${n(x + 2)} ${n(y - 26)}) scale(${n((0.6 + 0.4 * p.think) * 100) / 100})` })}>` +
      El(-10, 48, 5, 5, "#fff", ' stroke="#2B417E" stroke-width="3"') +
      El(0, 34, 8, 8, "#fff", ' stroke="#2B417E" stroke-width="3"') +
      P("M-14 -28H74A22 22 0 0 1 74 18H-14A22 22 0 0 1 -14 -28Z", "#fff", "#2B417E", 4) +
      P("M-6 -5H66", "none", "#C3CADB", 5) +
      [0, 1, 2]
        .map((i) => {
          const on = (T * 1.4) % 4 > i + 0.4;
          return `<circle${J("d" + i, { r: on ? 9 : 7, fill: on ? "#FFB71B" : "#fff" })} cx="${-4 + i * 34}" cy="-5" stroke="#2B417E" stroke-width="3.5"></circle>`;
        })
        .join("") +
      "</g>";
    return p.bare ? `<g transform="translate(${p.bx || 72} ${p.byy || -128}) scale(.62)">${s}</g>` : s;
  }
  let conf = "";
  function confetti(x, y) {
    const C = ["#FFB71B", "#E4573D", "#0B7264", "#8C2F5E", "#5E86E0"];
    conf =
      `<g${J("cf", { opacity: n(p.conf) })}>` +
      Array.from({ length: 16 }, (_, i) => {
        const a = i * 2.399,
          f = (p.t * 0.5 + i * 0.137) % 1,
          R = 90 + (i % 5) * 22,
          X = x + Math.cos(a) * R * (0.95 + f * 0.4),
          Y = y - 70 + Math.sin(a) * 70 + f * f * 190 - f * 70;
        return `<g${J("c" + i, { transform: `translate(${n(X)} ${n(Y)}) rotate(${n(i * 47 + p.t * 200)})`, opacity: n(Math.min(1, (1 - f) * 2.5) * 10) / 10 })}>${i % 3 ? `<rect x="-6" y="-4" width="12" height="8" rx="2" fill="${C[i % 5]}"></rect>` : El(0, 0, 5, 5, C[i % 5])}</g>`;
      }).join("") +
      "</g>";
    return "";
  }
  const root = (gy, inner) =>
    `<ellipse${J("sh", { rx: n(84 * (1 + p.y / 260)), opacity: n((0.16 + p.y / 900) * 100) / 100 })} cx="200" cy="${gy + 3}" ry="9" fill="#16213F"></ellipse><g${J("root", { transform: `translate(0 ${n(p.y)}) rotate(${n(p.rot)} 200 ${gy}) translate(200 ${gy}) scale(${Math.round(p.sx * 1000) / 1000} ${Math.round(p.sy * 1000) / 1000}) translate(-200 ${-gy})` })}>${inner}</g>`;
  const head = (x, y, s, inner) =>
    `<g${J("head", { transform: `translate(${n(x + p.hx)} ${n(y + p.hy)}) rotate(${n(p.hr)})` })}>${s === 1 ? inner : `<g transform="scale(${s})">${inner}</g>`}</g>`;
  const body = CAST[name]({ p, J, tr, P, El, form, tube, curve, ang, face, fx, confetti, root, head, u, view: view || "truoc" });
  return { s: conf + body, j };
}
const CAST = {};
CAST.nghe = function (k) {
  const { p, J, P, El, form, tube, ang, face, fx, confetti, root, head, view } = k;
  const C = {
    b: "#7C8DBD",
    d: "#62729F",
    h: "#98A8D4",
    m: "#F7DCC8",
    m2: "#E9BFA9",
    ear: "#EE9F98",
    horn: "#FFF1CF",
    horn2: "#E5C98B",
    hair: "#2B3768",
    hoof: "#2B3768",
    L: "#1F2849",
    g: "#FFB71B",
    g2: "#D98E00",
  };
  const hoof = (x, y, r) =>
    `<g transform="translate(${x} ${y}) rotate(${r || 0})">${P("M-19 -9C-19 -20 19 -20 19 -9L22 9C22 15 3 15 2 9L0 1L-2 9C-3 15 -22 15 -22 9Z", C.hoof, C.L, 4)}${P("M-13 -8C-10 -13 -4 -14 2 -14", "none", "#5566A0", 3.5)}</g>`;
  const ticket = `<g${J("tag", { transform: `rotate(${Math.round(p.tag * 10) / 10} 0 -30)` })}>${P("M-30 -14H30V-5A6 6 0 0 0 30 7V16H-30V7A6 6 0 0 0 -30 -5Z", C.g, C.L, 4)}${P("M-16 -5V1A5 5 0 0 0 -11 6H-2", "none", C.L, 4)}${El(6, 6, 4, 4, "#fff", ` stroke="${C.L}" stroke-width="3"`)}${P("M18 -8V12", "none", C.L, 2.5, ' stroke-dasharray="2 5"')}</g>`;
  if (view === "nghieng") {
    const H = "M-58 -92C-62 -146 -8 -166 30 -146C52 -134 58 -112 70 -100C104 -94 112 -52 94 -32C78 -14 44 -20 18 -12C-28 -4 -54 -42 -58 -92Z";
    return root(
      410,
      `<g transform="rotate(${p.tail} 146 330)">${P("M150 330C118 326 104 344 104 372", "none", C.L, 12)}${P("M150 330C118 326 104 344 104 372", "none", C.b, 5)}${P("M104 366C92 380 94 396 106 404C116 394 116 380 104 366Z", C.hair, C.L, 3.5)}</g>` +
        tube("l2", 214, 356, 222, 392, 0, 34, C.d, C.L) +
        hoof(226, 400) +
        form(
          "b",
          "M196 222C246 224 264 286 262 330C260 372 232 386 198 386C160 386 140 366 142 326C144 278 160 222 196 222Z",
          C.b,
          C.L,
          El(150, 330, 34, 90, C.d) + El(256, 334, 26, 48, C.m),
        ) +
        tube("l1", 182, 356, 184, 392, 0, 36, C.b, C.L) +
        hoof(188, 400) +
        P("M176 232C196 250 226 250 240 236", "none", C.L, 9) +
        P("M176 232C196 250 226 250 240 236", "none", C.g, 4) +
        `<g transform="translate(246 268) scale(.72 .95)">${ticket}</g>` +
        tube("a1", 196, 266, 214, 322, 10, 29, C.b, C.L) +
        hoof(216, 328, -14) +
        head(
          196,
          232,
          1,

          form(
            "h",
            H,
            C.b,
            C.L,
            El(-52, -60, 40, 80, C.d) +
              El(8, -150, 30, 10, C.h, ' transform="rotate(-8 8 -150)"') +
              El(92, -54, 52, 50, C.m) +
              P("M44 -20C70 -14 96 -22 104 -44L120 0H40Z", C.m2),
          ) +
            P("M16 -148C22 -172 52 -168 50 -146C66 -146 66 -126 52 -118C40 -126 24 -130 16 -148Z", C.hair, C.L, 4) +
            El(88, -76, 5, 7, C.L, ' transform="rotate(-24 88 -76)"') +
            P("M100 -48C90 -36 74 -34 62 -42", "none", C.L, 4.5) +
            El(28, -92, 10.5, 13.5, C.L) +
            El(31, -97, 4, 4.5, "#fff") +
            El(24, -86, 2, 2.2, "#fff") +
            P("M18 -118Q28 -124 38 -117", "none", C.hair, 5) +
            El(36, -62, 12, 7, "#F08A7E", ' opacity=".6"') +
            P("M12 -150C-6 -148 -34 -160 -40 -200C-70 -172 -56 -124 -10 -120C4 -122 14 -136 12 -150Z", C.horn, C.L, 4) +
            P("M-48 -178C-52 -152 -36 -134 -10 -131", "none", C.horn2, 5) +
            P("M-8 -112C-30 -128 -72 -122 -86 -88C-62 -70 -24 -72 -6 -88", C.b, C.L, 4) +
            P("M-18 -108C-36 -116 -60 -110 -70 -94C-52 -86 -30 -88 -18 -98Z", C.ear),
        ),
    );
  }
  const T = p.turn,
    aL = [128 + p.aLx, 322 + p.aLy, -8 + p.aLb],
    aR = [272 + p.aRx, 322 + p.aRy, 8 + p.aRb];
  const H = "M0 -166C58 -166 90 -128 86 -80C83 -34 54 -8 0 -8C-54 -8 -83 -34 -86 -80C-90 -128 -58 -166 0 -166Z";
  const r1 = (x) => Math.round(x * 10) / 10;
  const ear = (i, r) =>
    `<g${J(i < 0 ? "eaL" : "eaR", { transform: `translate(${r1(i * 78 - T * 8)} -104) rotate(${r1(i * r)})` })}><g transform="scale(${i} 1)">${P("M-4 -16C22 -36 64 -28 80 4C58 26 20 26 -4 14Z", C.b, C.L, 4)}${P("M10 -10C30 -20 54 -14 66 4C48 14 26 14 10 6Z", C.ear)}${P("M10 -10C30 -20 54 -14 66 4C50 -6 28 -8 10 0Z", "#D9807C")}</g></g>`;
  const horn = (i) =>
    `<g${J(i < 0 ? "hoL" : "hoR", { transform: `translate(${r1(i * 46 - T * 7)} -140)` })}><g transform="scale(${i} 1)">${P("M-14 -10C12 -10 34 -24 32 -60C64 -34 52 14 6 18Z", C.horn, C.L, 4)}${P("M40 -42C48 -18 34 4 10 9", "none", C.horn2, 5)}</g></g>`;
  const wrap = (key, x, y, r, inner) => `<g${J(key, { transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(r)})` })}>${inner}</g>`;
  const armL = tube("aL", 148, 262, aL[0], aL[1], aL[2], 29, C.b, C.L) + wrap("hL", aL[0], aL[1], ang(148, 262, ...aL), hoof(0, 6));
  const aRg = ang(252, 262, ...aR);
  const armR =
    tube("aR", 252, 262, aR[0], aR[1], aR[2], 29, C.b, C.L) +
    wrap(
      "fl",
      aR[0],
      aR[1],
      0,
      `<g${J("fg", { opacity: r1(p.flag), transform: `rotate(${r1(14 + Math.sin(p.t * 7) * 12)}) scale(${r1(0.3 + 0.7 * p.flag)})` })}>${P("M0 20V-86", "none", C.L, 9)}${P("M0 18V-84", "none", "#C98A4B", 4)}${P("M3 -84C24 -96 44 -72 68 -84V-42C44 -30 24 -54 3 -42Z", C.g, C.L, 4)}${P("M18 -72V-66A7 7 0 0 0 25 -59H38", "none", C.L, 5)}${El(47, -58, 5, 5, "#fff", ` stroke="${C.L}" stroke-width="3"`)}</g>`,
    ) +
    wrap("hR", aR[0], aR[1], aRg, hoof(0, 6));
  const up = aL[1] < 270;
  return (
    root(
      410,
      `<g${J("tail", { transform: `rotate(${r1(p.tail)} 250 344)` })}>${P("M246 346C280 350 300 334 304 306", "none", C.L, 12)}${P("M246 346C280 350 300 334 304 306", "none", C.b, 5)}${P("M304 312C292 298 296 280 310 272C320 284 318 302 304 312Z", C.hair, C.L, 3.5)}</g>` +
        [-1, 1]
          .map(
            (i) =>
              `<g${J(i < 0 ? "lgL" : "lgR", { transform: `rotate(${r1(i < 0 ? p.legL : p.legR)} ${200 + i * 32} 356)` })}>${P(`M${200 + i * 32} 352V390`, "none", C.L, 45, ' style="stroke-linecap:butt"')}${P(`M${200 + i * 32} 352V390`, "none", i < 0 ? C.d : C.b, 37)}${hoof(200 + i * 32, 400)}</g>`,
          )
          .join("") +
        form(
          "b",
          "M200 222C246 222 272 288 272 330C272 374 242 388 200 388C158 388 128 374 128 330C128 288 154 222 200 222Z",
          C.b,
          C.L,
          El(134, 330, 34, 96, C.d) + El(200, 336, 44, 42, C.m) + P("M150 236C176 262 226 262 250 236V214H150Z", C.d),
        ) +
        P("M160 240C176 262 190 266 200 268C210 266 224 262 240 240", "none", C.L, 9) +
        P("M160 240C176 262 190 266 200 268C210 266 224 262 240 240", "none", C.g, 4) +
        `<g transform="translate(200 288) scale(.92)">${ticket}</g>` +
        armL +
        armR +
        head(
          200,
          238,
          1,
          ear(-1, p.earL) +
            ear(1, p.earR) +
            horn(-1) +
            horn(1) +
            form(
              "h",
              H,
              C.b,
              C.L,
              El(-78, -70, 34, 90, C.d) + El(26, -152, 38, 9, C.h, ' transform="rotate(10 26 -152)"') + P("M-60 -20C-20 0 40 0 70 -30V10H-70Z", C.d),
            ) +
            `<g${J("tuft", { transform: `translate(${r1(T * 5)} 0)` })}>${P("M-36 -152C-48 -176 -26 -190 -10 -180C-6 -200 26 -204 28 -182C46 -180 46 -156 34 -148C30 -136 20 -134 18 -120C10 -130 4 -128 -2 -114C-8 -130 -16 -128 -22 -126C-22 -138 -32 -140 -36 -152Z", C.hair, C.L, 4)}${P("M-20 -158C-20 -168 -12 -172 -6 -166M10 -164C14 -172 22 -170 22 -162", "none", "#5566A0", 4)}</g>` +
            `<g${J("mz", { transform: `translate(${r1(T * 16)} 0)` })}>${form("mzc", "M0 -70C36 -70 62 -58 62 -38C62 -14 36 -2 0 -2C-36 -2 -62 -14 -62 -38C-62 -58 -36 -70 0 -70Z", C.m, C.L, P("M-62 -30C-40 0 40 0 62 -30V10H-62Z", C.m2), 4)}${El(-20, -54, 5, 6.5, C.L, ' transform="rotate(18 -20 -54)"')}${El(20, -54, 5, 6.5, C.L, ' transform="rotate(-18 20 -54)"')}</g>` +
            face({ L: C.L, ex: 42, ey: -95, rx: 12.5, ry: 16, bx: 66, byy: -66, br: 11, bh: 29, bw: 10, bc: C.hair, my: -35, ts: 12, sw: 5 }) +
            fx(74, -176),
        ),
    ) + confetti(200, 170)
  );
};
/* phần dùng chung cho năm người */
const HUM = {
  hand: (k, key, x, y, r, sk, L, s) =>
    `<g${k.J(key, { transform: `translate(${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}) rotate(${Math.round(r)})` + (s ? ` scale(${s})` : "") })}>${k.P("M-9 -10C-13 4 -11 18 0 19C11 18 13 4 9 -10", sk, L, 3.5)}${k.P("M9 3C15 4 15 12 8 13", "none", L, 3.5)}</g>`,
  arm: (k, id, x0, y0, x1, y1, b, w, sleeve, skin, L, f, hs) => {
    if (k.p.bare) return "";
    const a = k.ang(x0, y0, x1, y1, b);
    return (
      (f < 1 ? k.tube(id + "s", x0, y0, x1, y1, b, w - 7, skin, L) : "") +
      HUM.hand(k, id + "h", x1, y1, a, skin, L, hs) +
      k.tube(id, x0, y0, x1, y1, b, w, sleeve, L, f < 1 ? f : 0.88, "round")
    );
  },
  leg: (k, x, y0, y1, w, c, L) =>
    `<path d="M${x} ${y0}V${y1}" stroke="${L}" stroke-width="${w + 7}"></path><path d="M${x} ${y0}V${y1}" stroke="${c}" stroke-width="${w}"></path>`,
  shoe: (k, x, y, i, c, L, s) =>
    k.P(
      `M${x - i * 13} ${y - 14}H${x + i * 13}C${x + i * 30} ${y - 12} ${x + i * 32} ${y} ${x + i * 28} ${y}H${x - i * 14}C${x - i * 17} ${y} ${x - i * 16} ${y - 10} ${x - i * 13} ${y - 14}Z`,
      c,
      L,
      4,
    ) + (s ? k.P(`M${x - i * 14} ${y - 4}H${x + i * 28}`, "none", s, 4) : ""),
};
const SIDEFACE =
  "M-46 -66C-54 -116 -20 -138 14 -132C40 -126 48 -104 46 -84C47 -78 60 -64 59 -57C58 -52 48 -53 48 -48C52 -44 51 -38 47 -35C48 -16 34 -6 14 -6C-16 -6 -40 -24 -46 -66Z";
/* ---------- Cô Mai ---------- */
CAST.mai = function (k) {
  const { p, J, P, El, form, face, fx, confetti, root, head, view } = k;
  const C = {
    s: "#F6CDAE",
    s2: "#E8AF8C",
    L: "#2A2140",
    hair: "#2B2238",
    hair2: "#54466B",
    n: "#2F4A93",
    nd: "#223672",
    nl: "#4C6BBC",
    g: "#FFB71B",
    w: "#FFFDF7",
    w2: "#DCE1EE",
  };
  const badge = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${El(0, 0, 13, 13, C.g, ` stroke="${C.L}" stroke-width="3.5"`)}${P("M-5 -6V-1A5 5 0 0 0 0 4H4", "none", C.L, 3.5)}</g>`;
  const paddle = (x, y, r) =>
    p.bare
      ? ""
      : `<g${J("pd", { transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(${r})` })}>${P("M0 14V-40", "none", C.L, 11)}${P("M0 12V-40", "none", "#C98A4B", 5)}${El(0, -64, 28, 28, C.w, ` stroke="${C.L}" stroke-width="4"`)}${El(0, -64, 19, 19, "none", ` stroke="${C.g}" stroke-width="7"`)}${P("M-7 -72V-66A8 8 0 0 0 1 -58H6", "none", C.nd, 5)}</g>`;
  if (view === "nghieng")
    return root(
      450,
      HUM.leg(k, 196, 380, 436, 30, C.w2, C.L) +
        HUM.shoe(k, 198, 449, 1, C.nd, C.L) +
        HUM.leg(k, 186, 380, 436, 30, C.w, C.L) +
        HUM.shoe(k, 188, 449, 1, C.nd, C.L) +
        P("M184 150V190H212V150Z", C.s2, C.L, 4) +
        form(
          "b",
          "M178 180C190 172 212 174 218 186C230 206 232 224 224 262C234 300 238 350 240 402C214 410 172 410 146 402C152 350 162 300 172 262C162 230 164 196 178 180Z",
          C.n,
          C.L,
          El(156, 300, 30, 150, C.nd) + P("M196 270C192 320 190 370 190 410", "none", C.nd, 4),
        ) +
        P("M182 178C194 186 208 186 216 180", "none", C.L, 12) +
        P("M182 178C194 186 208 186 216 180", "none", C.g, 5) +
        HUM.arm(k, "a", 192, 204, 214, 298, 12, 25, C.n, C.s, C.L, 1) +
        P("M203 282L221 278", "none", C.g, 5) +
        head(
          196,
          178,
          0.92,
          P("M-34 -34C-66 -44 -76 -12 -54 0C-38 8 -22 -6 -24 -22Z", C.hair, C.L, 4) +
            form("h", SIDEFACE, C.s, C.L, El(-40, -40, 34, 60, C.s2)) +
            P(
              "M14 -106C-8 -104 -12 -80 -14 -66C-22 -74 -32 -60 -20 -50C-20 -36 -28 -24 -34 -22C-60 -50 -64 -110 -34 -128C-10 -142 34 -138 44 -108Z",
              C.hair,
              C.L,
              4,
            ) +
            El(-13, -58, 8, 10, C.s, ` stroke="${C.L}" stroke-width="3.5"`) +
            El(-12, -44, 4, 4, C.g, ` stroke="${C.L}" stroke-width="2.5"`) +
            form(
              "c",
              "M-50 -112C-62 -152 -24 -176 18 -170C46 -166 52 -148 46 -132L42 -112C14 -120 -20 -120 -50 -112Z",
              C.n,
              C.L,
              El(-40, -140, 26, 40, C.nd) + P("M-56 -114C-20 -126 14 -126 50 -114", "none", C.g, 12),
            ) +
            P("M38 -122C58 -122 76 -110 76 -102C62 -106 48 -106 34 -108Z", C.nd, C.L, 4) +
            badge(34, -140, 0.7) +
            El(27, -70, 5.5, 8, C.L) +
            El(29, -73, 2, 2.5, "#fff") +
            P("M20 -78Q28 -86 36 -76M36 -77l6 -4", "none", C.L, 3) +
            P("M18 -92Q28 -98 38 -91", "none", C.hair, 4) +
            El(26, -48, 9, 5.5, "#F08A7E", ' opacity=".6"') +
            P("M47 -40C42 -33 34 -31 28 -34", "none", C.L, 3.5),
        ),
    );
  const aL = [136 + p.aLx, 298 + p.aLy, 8 + p.aLb],
    aR = [286 + p.aRx, 214 + p.aRy, 66 + p.aRb];
  return (
    root(
      450,
      [-1, 1].map((i) => HUM.leg(k, 200 + i * 24, 370, 436, 32, i < 0 ? C.w2 : C.w, C.L) + HUM.shoe(k, 200 + i * 24, 449, i, C.nd, C.L)).join("") +
        HUM.arm(k, "aL", 162, 204, ...aL, 25, C.nd, C.s, C.L, 1) +
        P("M186 150V188H214V150Z", C.s2, C.L, 4) +
        form(
          "b",
          "M172 180C156 184 148 196 150 210L166 264C156 300 146 350 138 402C162 412 238 412 262 402C254 350 244 300 234 264L250 210C252 196 244 184 228 180C212 188 188 188 172 180Z",
          C.n,
          C.L,
          El(146, 300, 26, 150, C.nd) +
            El(262, 250, 26, 60, C.nl, ' opacity=".55"') +
            P("M176 300C174 340 174 380 176 412M226 300C228 340 228 380 226 412", "none", C.nd, 4),
        ) +
        P("M200 190C214 196 232 206 242 222", "none", C.g, 5) +
        [
          [206, 194],
          [222, 203],
          [236, 214],
        ]
          .map((q) => El(...q, 4.5, 4.5, C.g, ` stroke="${C.L}" stroke-width="2.5"`))
          .join("") +
        badge(178, 220, 0.72) +
        P("M180 180C190 190 210 190 220 180", "none", C.L, 13) +
        P("M180 180C190 190 210 190 220 180", "none", C.g, 6) +
        paddle(aR[0] + 2, aR[1] - 6, 8) +
        HUM.arm(k, "aR", 238, 204, ...aR, 25, C.n, C.s, C.L, 1) +
        head(
          200,
          178,
          0.92,
          El(-52, -26, 22, 20, C.hair, ` stroke="${C.L}" stroke-width="4"`) +
            P("M-58 -70C-66 -30 -40 -10 0 -10C40 -10 66 -30 58 -70Z", C.hair, C.L, 4) +
            [-1, 1]
              .map(
                (i) => El(i * 55, -62, 8, 11, C.s, ` stroke="${C.L}" stroke-width="4"`) + El(i * 56, -46, 4.5, 4.5, C.g, ` stroke="${C.L}" stroke-width="2.5"`),
              )
              .join("") +
            form("h", "M-55 -80C-56 -132 56 -132 55 -80C55 -40 30 -4 0 -4C-30 -4 -55 -40 -55 -80Z", C.s, C.L, El(-54, -50, 24, 60, C.s2)) +
            form(
              "hr",
              "M-56 -66C-64 -130 64 -130 56 -66C48 -84 30 -98 8 -102C-6 -88 -40 -84 -56 -66Z",
              C.hair,
              C.L,
              P("M-34 -92C-24 -96 -10 -100 -2 -106", "none", C.hair2, 5),
            ) +
            form(
              "c",
              "M-60 -104C-84 -142 -48 -172 0 -172C48 -172 84 -142 60 -104C30 -114 -30 -114 -60 -104Z",
              C.n,
              C.L,
              El(-60, -140, 30, 40, C.nd) + El(26, -162, 30, 8, C.nl) + P("M-70 -110C-30 -124 30 -124 70 -110", "none", C.g, 12),
            ) +
            P("M-48 -110C-24 -118 24 -118 48 -110C44 -94 24 -92 0 -92C-24 -92 -44 -94 -48 -110Z", C.nd, C.L, 4) +
            badge(0, -142, 0.95) +
            face({
              L: C.L,
              ex: 23,
              ey: -62,
              rx: 6.5,
              ry: 9,
              bx: 36,
              byy: -42,
              br: 10,
              bh: 19,
              bw: 10,
              bs: 4,
              bc: C.hair,
              my: -26,
              ms: 0.8,
              mlw: 3.5,
              lash: 5,
              sw: 4,
              pre: P("M-3 -46Q1 -41 5 -45", "none", C.s2, 4),
            }) +
            fx(56, -164),
        ),
    ) + confetti(200, 140)
  );
};
/* ---------- Bin ---------- */
CAST.bin = function (k) {
  const { p, J, P, El, form, face, fx, confetti, root, head, view } = k;
  const C = {
    s: "#FAD3B0",
    s2: "#EDB48D",
    L: "#123B3A",
    ink: "#2A2140",
    hair: "#3B2A2A",
    g: "#1E9C86",
    gd: "#14796A",
    gl: "#4FC0A9",
    b: "#FFE3A3",
    sp: "#FFB71B",
    n: "#34508F",
    w: "#fff",
    r: "#E4573D",
  };
  const spike = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s || 1})">${P("M-13 6L0 -20L13 6Z", C.sp, C.L, 4)}</g>`;
  const teeth = (pts) => pts.map((q) => `<g transform="translate(${q[0]} ${q[1]}) rotate(${q[2]})">${P("M-7 -2L0 10L7 -2Z", "#fff", C.L, 2.5)}</g>`).join("");
  const glass = (x, y, r) =>
    p.bare
      ? ""
      : `<g${J("gl", { transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(${r})` })}>${P("M0 14V-26", "none", C.L, 13)}${P("M0 13V-26", "none", "#E4573D", 6)}${El(0, -50, 24, 24, "#D6EEFA", ` stroke="${C.L}" stroke-width="10"`)}${El(0, -50, 24, 24, "none", ` stroke="${C.sp}" stroke-width="4.5"`)}${P("M-11 -54C-10 -61 -5 -64 1 -65", "none", "#fff", 4.5)}</g>`;
  const foot = (x, i) =>
    HUM.leg(k, x, 396, 430, 24, C.s, C.L) +
    `<path d="M${x - 11.5} 424H${x + 11.5}" stroke="#fff" stroke-width="9"></path>` +
    HUM.shoe(k, x, 449, i, C.r, C.L, "#fff");
  if (view === "nghieng")
    return root(
      450,
      P("M170 346C132 350 104 376 86 418C130 424 168 410 184 388Z", C.g, C.L, 4) +
        spike(140, 358, -46, 0.7) +
        spike(112, 384, -52, 0.6) +
        foot(212, 1) +
        foot(192, 1) +
        P("M172 372H232V404H172Z", C.n, C.L, 4) +
        form(
          "b",
          "M182 284C206 276 226 284 232 304C240 334 240 360 236 384C212 392 186 392 168 384C162 350 164 304 182 284Z",
          C.g,
          C.L,
          El(238, 344, 22, 46, C.b) + El(166, 330, 20, 70, C.gd),
        ) +
        spike(164, 324, -84, 0.75) +
        HUM.arm(k, "a", 198, 308, 226, 352, 12, 24, C.g, C.s, C.L, 1) +
        head(
          200,
          290,
          1,
          spike(-66, -66, -88, 1) +
            spike(-52, -112, -52, 1.1) +
            spike(-10, -142, -12, 1.15) +
            form(
              "hd",
              "M-62 -60C-74 -128 -28 -150 14 -146C44 -144 60 -126 58 -108C34 -108 20 -92 18 -66C16 -40 22 -20 28 -4C-20 6 -54 -14 -62 -60Z",
              C.g,
              C.L,
              El(-60, -50, 30, 70, C.gd) + El(6, -138, 28, 8, C.gl),
            ) +
            form(
              "h",
              "M28 -104C40 -108 52 -100 52 -84C53 -78 66 -66 65 -59C64 -53 54 -54 54 -48C57 -44 56 -36 51 -33C52 -14 42 -4 26 -4C14 -30 12 -76 28 -104Z",
              C.s,
              C.L,
              El(16, -50, 14, 60, C.s2),
            ) +
            P("M26 -104C38 -110 54 -102 54 -88C42 -80 34 -86 30 -74C24 -82 22 -96 26 -104Z", C.hair, C.L, 3.5) +
            teeth([
              [34, -107, -8],
              [50, -103, -20],
            ]) +
            El(18, -124, 9, 10, "#fff", ` stroke="${C.L}" stroke-width="3.5"`) +
            El(21, -123, 4, 5, C.L) +
            El(37, -66, 6, 8.5, C.ink) +
            El(39, -69, 2.2, 2.8, "#fff") +
            El(34, -44, 9, 6, "#F08A7E", ' opacity=".7"') +
            P("M51 -38C46 -29 38 -27 32 -30", "none", C.L, 3.5),
        ),
    );
  const aL = [122 + p.aLx, 356 + p.aLy, 8 + p.aLb],
    aR = [292 + p.aRx, 322 + p.aRy, 54 + p.aRb];
  return (
    root(
      450,
      P("M238 356C276 356 300 380 316 420C276 428 244 412 226 392Z", C.g, C.L, 4) +
        spike(272, 362, 42, 0.7) +
        spike(298, 388, 54, 0.6) +
        foot(178, -1) +
        foot(222, 1) +
        P("M154 368H246V408H206L200 396L194 408H154Z", C.n, C.L, 4) +
        form(
          "b",
          "M200 280C236 280 250 304 252 332C253 356 252 372 248 386C222 394 178 394 152 386C148 372 147 356 148 332C150 304 164 280 200 280Z",
          C.g,
          C.L,
          El(148, 340, 22, 70, C.gd) + El(200, 344, 32, 44, C.b) + P("M172 330H228M170 350H230M174 370H226", "none", "#EBC56F", 4),
        ) +
        HUM.arm(k, "aL", 160, 310, ...aL, 25, C.gd, C.s, C.L, 1) +
        glass(aR[0] + 2, aR[1] - 4, 14) +
        HUM.arm(k, "aR", 240, 310, ...aR, 25, C.g, C.s, C.L, 1) +
        head(
          200,
          294,
          1,
          spike(0, -150, 0, 1.25) +
            spike(-44, -138, -28, 1) +
            spike(44, -138, 28, 1) +
            form(
              "hd",
              "M0 -150C58 -150 88 -114 84 -66C81 -20 50 2 0 2C-50 2 -81 -20 -84 -66C-88 -114 -58 -150 0 -150Z",
              C.g,
              C.L,
              El(-82, -60, 30, 90, C.gd) + El(24, -140, 34, 8, C.gl),
            ) +
            [-1, 1].map((i) => El(i * 40, -124, 12, 13, "#fff", ` stroke="${C.L}" stroke-width="3.5"`) + El(i * 38, -122, 5, 6, C.L)).join("") +
            form(
              "h",
              "M0 -106C44 -106 64 -84 62 -52C60 -20 34 -4 0 -4C-34 -4 -60 -20 -62 -52C-64 -84 -44 -106 0 -106Z",
              C.s,
              C.L,
              El(-62, -44, 22, 50, C.s2) +
                P("M-64 -72C-50 -80 -40 -82 -32 -78C-26 -88 -12 -90 -4 -82C6 -92 20 -90 26 -80C38 -86 54 -80 64 -70V-120H-64Z", C.hair) +
                P("M-62 -70C-50 -80 -40 -82 -32 -78C-26 -88 -12 -90 -4 -82C6 -92 20 -90 26 -80C38 -86 54 -80 62 -70", "none", C.L, 3.5),
            ) +
            teeth([
              [-44, -96, 22],
              [-22, -105, 8],
              [0, -108, 0],
              [22, -105, -8],
              [44, -96, -22],
            ]) +
            face({
              L: C.L,
              ink: C.ink,
              ex: 27,
              ey: -56,
              rx: 8.5,
              ry: 11,
              bx: 44,
              byy: -35,
              br: 11,
              bh: 18,
              bw: 9,
              bs: 4.5,
              bc: C.hair,
              my: -26,
              ms: 0.95,
              gap: 1,
              mlw: 3.5,
              pre:
                P("M-4 -42Q0 -38 4 -42", "none", C.s2, 4.5) +
                El(-40, -32, 1.8, 1.8, "#D08A60") +
                El(-47, -37, 1.8, 1.8, "#D08A60") +
                El(41, -32, 1.8, 1.8, "#D08A60") +
                El(48, -37, 1.8, 1.8, "#D08A60"),
            }) +
            fx(72, -150),
        ),
    ) + confetti(200, 190)
  );
};
/* ---------- Khoa ---------- */
CAST.khoa = function (k) {
  const { p, J, P, El, form, face, fx, confetti, root, head, view } = k;
  const C = {
    s: "#EDBE98",
    s2: "#D99E76",
    L: "#2B2147",
    hair: "#3A2C4F",
    hair2: "#66517F",
    v: "#8468C9",
    vd: "#664BA9",
    vl: "#A48CDF",
    w: "#FFF8EC",
    j: "#4A5F93",
    jd: "#384A78",
    r: "#C4532F",
    g: "#FFB71B",
  };
  const books = (x, y) =>
    p.bare
      ? ""
      : `<g${J("bk", { transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(-4)` })}>${P("M-34 -2H34V16H-34Z", "#0B7264", C.L, 4)}${P("M-32 12H30", "none", "#fff", 3)}${P("M-30 -22H38V-3H-30Z", C.g, C.L, 4)}${P("M-28 -7H34", "none", "#fff", 3)}${P("M-34 -42H28V-23H-34Z", C.r, C.L, 4)}${P("M-30 -27H24", "none", "#fff", 3)}</g>`;
  const glasses = (x) =>
    [-1, 1].map((i) => El(i * 24, -66, 19, 18, "#fff", ` fill-opacity=".12" stroke="${C.L}" stroke-width="4.5"`)).join("") +
    P("M-6 -68Q0 -73 6 -68", "none", C.L, 4.5);
  if (view === "nghieng")
    return root(
      450,
      HUM.leg(k, 208, 330, 436, 30, C.jd, C.L) +
        HUM.shoe(k, 210, 449, 1, C.w, C.L, C.r) +
        HUM.leg(k, 190, 330, 436, 30, C.j, C.L) +
        HUM.shoe(k, 192, 449, 1, C.w, C.L, C.r) +
        P("M176 196C140 196 128 220 128 262C128 296 142 308 176 306Z", C.r, C.L, 4) +
        P("M134 262H170", "none", C.L, 4) +
        P("M186 150V194H210V150Z", C.s2, C.L, 4) +
        form(
          "b",
          "M180 184C200 176 220 184 226 206C236 250 234 300 230 342C210 348 186 348 170 342C164 290 164 214 180 184Z",
          C.v,
          C.L,
          El(164, 270, 18, 90, C.vd),
        ) +
        P("M194 190C184 220 184 260 176 292", "none", C.L, 14) +
        P("M194 190C184 220 184 260 176 292", "none", C.r, 7) +
        HUM.arm(k, "a", 202, 212, 228, 302, 12, 25, C.v, C.s, C.L, 1) +
        P("M180 184C190 194 208 194 218 186", "none", C.L, 14) +
        P("M180 184C190 194 208 194 218 186", "none", C.vl, 7) +
        head(
          196,
          180,
          0.94,
          form("h", SIDEFACE, C.s, C.L, El(-40, -40, 34, 60, C.s2)) +
            P(
              "M20 -104C2 -104 -8 -94 -8 -72C-18 -72 -24 -56 -34 -40C-58 -60 -68 -104 -44 -128C-40 -146 -14 -152 0 -146C14 -160 42 -152 44 -140C62 -138 62 -114 48 -104C40 -112 30 -112 20 -104Z",
              C.hair,
              C.L,
              4,
            ) +
            P("M-38 -112C-34 -124 -22 -132 -12 -132M8 -136C16 -142 26 -142 32 -136", "none", C.hair2, 5) +
            El(-11, -60, 8, 11, C.s, ` stroke="${C.L}" stroke-width="3.5"`) +
            P("M12 -68H-10", "none", C.L, 4) +
            El(31, -68, 12, 17, "#fff", ` fill-opacity=".15" stroke="${C.L}" stroke-width="4.5"`) +
            El(33, -66, 5, 7.5, C.L) +
            El(35, -69, 2, 2.4, "#fff") +
            P("M22 -96Q31 -103 40 -94", "none", C.hair, 5) +
            P("M46 -36C40 -31 34 -32 29 -35", "none", C.L, 3.5) +
            P("M-20 -76L10 -90", "none", C.L, 10) +
            P("M-20 -76L8 -89", "none", C.g, 5),
        ),
    );
  const aL = [206 + p.aLx, 298 + p.aLy, 46 + p.aLb],
    aR = [260 + p.aRx, 298 + p.aRy, -8 + p.aRb];
  return (
    root(
      450,
      P("M152 200C136 206 134 230 136 286H264C266 230 264 206 248 200Z", C.r, C.L, 4) +
        [-1, 1].map((i) => HUM.leg(k, 200 + i * 20, 330, 436, 31, i < 0 ? C.jd : C.j, C.L) + HUM.shoe(k, 200 + i * 20, 449, i, C.w, C.L, C.r)).join("") +
        HUM.arm(k, "aR", 242, 212, ...aR, 25, C.v, C.s, C.L, 1) +
        P("M187 150V194H213V150Z", C.s2, C.L, 4) +
        form(
          "b",
          "M174 184C154 188 148 204 149 226L156 342C184 350 216 350 244 342L251 226C252 204 246 188 226 184C212 194 188 194 174 184Z",
          C.v,
          C.L,
          El(150, 280, 18, 90, C.vd) + P("M156 296C166 288 234 288 244 296L246 346H154Z", C.vd) + P("M166 298C180 292 220 292 234 298", "none", C.L, 3.5),
        ) +
        P("M176 186C178 204 192 214 200 214C208 214 222 204 224 186", "none", C.L, 16) +
        P("M176 186C178 204 192 214 200 214C208 214 222 204 224 186", "none", C.vl, 9) +
        P("M192 214V240M208 214V236", "none", C.w, 4) +
        P("M166 190C164 220 164 256 160 290M234 190C236 220 236 256 240 290", "none", C.L, 15) +
        P("M166 190C164 220 164 256 160 290M234 190C236 220 236 256 240 290", "none", C.r, 8) +
        books(aL[0] - 4, aL[1] - 26) +
        HUM.arm(k, "aL", 158, 212, ...aL, 25, C.v, C.s, C.L, 1) +
        head(
          200,
          180,
          0.94,
          [-1, 1].map((i) => El(i * 52, -60, 9, 13, C.s, ` stroke="${C.L}" stroke-width="4"`)).join("") +
            form("h", "M-51 -84C-52 -130 52 -130 51 -84C52 -30 34 -4 0 -4C-34 -4 -52 -30 -51 -84Z", C.s, C.L, El(-52, -50, 20, 70, C.s2)) +
            P(
              "M-52 -72C-70 -86 -70 -116 -52 -124C-52 -144 -26 -152 -14 -144C-4 -164 34 -162 36 -146C60 -148 72 -122 58 -108C64 -96 60 -80 52 -72C50 -86 46 -94 38 -100C30 -92 20 -92 12 -98C2 -88 -12 -90 -18 -98C-26 -92 -46 -92 -52 -72Z",
              C.hair,
              C.L,
              4,
            ) +
            P("M-44 -112C-42 -124 -30 -132 -20 -130M4 -138C12 -146 24 -144 28 -136", "none", C.hair2, 5) +
            P("M44 -88L70 -104", "none", C.L, 11) +
            P("M46 -89L68 -103", "none", C.g, 6) +
            face({
              L: C.L,
              ex: 24,
              ey: -65,
              rx: 6,
              ry: 8.5,
              bx: 34,
              byy: -40,
              br: 9,
              bh: 24,
              bw: 11,
              bs: 5,
              brow: 7,
              bc: C.hair,
              my: -26,
              ms: 0.75,
              mlw: 3.5,
              sw: 4,
              pre: P("M-37 -46Q-26 -41 -16 -46M16 -46Q26 -41 37 -46", "none", C.s2, 3.5) + P("M0 -50Q5 -44 -1 -42", "none", C.s2, 4) + glasses(),
            }) +
            `<g${J("sw", { opacity: p.zz ? 0 : 1 })}>${P("M56 -48C61 -41 63 -37 63 -33A7 7 0 0 1 49 -33C49 -37 51 -41 56 -48Z", "#7CC4F2", "#3E86B8", 2.5)}</g>` +
            fx(56, -150),
        ),
    ) + confetti(200, 140)
  );
};
/* ---------- Bà Sáu ---------- */
CAST.sau = function (k) {
  const { p, J, P, El, form, face, fx, confetti, root, head, view } = k;
  const C = {
    s: "#EFBE96",
    s2: "#D99C71",
    L: "#3B1B30",
    hair: "#D9D6DF",
    hair2: "#A39BAE",
    m: "#B4437A",
    md: "#8C2F5E",
    ml: "#D0689A",
    k: "#33283F",
    kd: "#241B2F",
    hat: "#F5DDA0",
    hd: "#DDB96A",
    hl: "#FFF0C8",
    br: "#E0983F",
    bd: "#B76E22",
    w: "#fff",
  };
  const fl = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s || 1})">${[0, 72, 144, 216, 288].map((a) => El(0, -6, 4, 5, "#FFD3E2", ` transform="rotate(${a})"`)).join("")}${El(0, 0, 3, 3, "#FFB71B")}</g>`;
  const banh = (x, y, r) =>
    p.bare
      ? ""
      : `<g${J("bm", { transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(${r})` })}>${P("M-15 14C-22 -26 -18 -62 0 -72C18 -62 22 -26 15 14Z", C.br, C.L, 4)}${P("M-4 -60C-9 -40 -9 -20 -7 4", "none", C.bd, 0)}${P("M6 -58C-2 -48 12 -40 2 -30C-6 -22 10 -16 4 -4", "none", "#5FAE4E", 6)}${P("M10 -46l3 10M9 -24l3 8", "none", "#E4573D", 5)}${P("M-22 -18L-10 -26L2 -16L12 -26L23 -16L18 24H-17Z", "#FFF8EC", C.L, 4)}${P("M-10 -2H12M-9 8H10", "none", "#E4573D", 3)}</g>`;
  const hat = (q) => q;
  if (view === "nghieng")
    return root(
      450,
      HUM.leg(k, 206, 376, 438, 38, C.kd, C.L) +
        HUM.shoe(k, 208, 449, 1, C.bd, C.L) +
        HUM.leg(k, 186, 376, 438, 38, C.k, C.L) +
        HUM.shoe(k, 188, 449, 1, C.bd, C.L) +
        form(
          "b",
          "M176 240C206 228 232 238 242 264C262 304 262 356 252 390C220 400 166 400 138 390C128 340 144 262 176 240Z",
          C.m,
          C.L,
          El(138, 330, 28, 90, C.md) + fl(232, 300) + fl(170, 372) + fl(214, 368) + fl(166, 300) + fl(244, 344),
        ) +
        HUM.arm(k, "a", 200, 272, 232, 338, 14, 32, C.m, C.s, C.L, 0.7) +
        head(
          196,
          244,
          1.02,
          El(-50, -52, 18, 18, C.hair, ` stroke="${C.L}" stroke-width="4"`) +
            form(
              "h",
              "M-46 -62C-52 -112 -20 -130 14 -126C40 -122 48 -100 46 -82C48 -76 60 -66 59 -59C58 -53 50 -54 50 -48C54 -44 54 -36 49 -32C52 -12 34 2 12 2C-18 2 -42 -20 -46 -62Z",
              C.s,
              C.L,
              El(-40, -30, 34, 60, C.s2),
            ) +
            P("M30 -104C6 -104 -6 -84 -10 -66C-20 -66 -26 -50 -34 -36C-56 -60 -54 -108 -26 -122C0 -132 34 -124 30 -104Z", C.hair, C.L, 4) +
            P("M-34 -70C-32 -90 -16 -106 4 -110", "none", C.hair2, 4) +
            El(-10, -54, 8, 10, C.s, ` stroke="${C.L}" stroke-width="3.5"`) +
            P("M20 -72Q28 -80 37 -71", "none", C.L, 4.5) +
            P("M10 -70l-7 -4M10 -64l-8 1", "none", C.s2, 3.5) +
            P("M18 -90Q28 -96 38 -88", "none", C.hair2, 5) +
            El(26, -46, 11, 7, "#F08A7E", ' opacity=".7"') +
            P("M49 -39C42 -26 30 -24 22 -34", "none", C.L, 4) +
            form(
              "n",
              "M-104 -84C-60 -110 -20 -160 2 -178C26 -160 62 -116 100 -90C40 -76 -50 -72 -104 -84Z",
              C.hat,
              C.L,
              P("M-90 -86C-40 -104 -10 -140 2 -178", "none", C.hd, 0) +
                El(-70, -90, 50, 50, C.hd, ' opacity=".6"') +
                P("M-70 -100C-20 -90 40 -92 74 -106M-40 -128C-14 -120 24 -120 46 -132", "none", C.hd, 4),
            ),
        ) +
        P("M168 244C190 258 222 256 238 244", "none", C.L, 20) +
        P("M168 244C190 258 222 256 238 244", "none", "#fff", 12) +
        P("M168 244C190 258 222 256 238 244", "none", C.k, 12, ' stroke-dasharray="7 9" style="stroke-linecap:butt"') +
        P("M196 250L190 296L212 292L212 252Z", "#fff", C.L, 4) +
        P("M194 268H212M192 282H212", "none", C.k, 6, ' style="stroke-linecap:butt"'),
    );
  const aL = [100 + p.aLx, 332 + p.aLy, 8 + p.aLb],
    aR = [304 + p.aRx, 300 + p.aRy, 58 + p.aRb];
  return (
    root(
      450,
      [-1, 1].map((i) => HUM.leg(k, 200 + i * 32, 376, 438, 42, i < 0 ? C.kd : C.k, C.L) + HUM.shoe(k, 200 + i * 32, 449, i, C.bd, C.L)).join("") +
        HUM.arm(k, "aL", 142, 270, ...aL, 33, C.md, C.s, C.L, 0.74, 1.15) +
        form(
          "b",
          "M164 240C132 248 122 280 116 320C112 350 112 374 116 390C160 402 240 402 284 390C288 374 288 350 284 320C278 280 268 248 236 240C212 250 188 250 164 240Z",
          C.m,
          C.L,
          El(116, 330, 30, 90, C.md) +
            P("M200 250V400", "none", C.md, 4) +
            P("M136 366H176V384H136ZM224 366H264V384H224Z", C.ml, C.md, 3) +
            fl(156, 300, 1.1) +
            fl(244, 290, 1.1) +
            fl(228, 338, 1.1) +
            fl(168, 346, 1.1) +
            fl(262, 346, 0.9) +
            fl(134, 340, 0.9) +
            [288, 322, 356].map((y) => El(200, y, 4.5, 4.5, "#FFD3E2", ` stroke="${C.md}" stroke-width="2.5"`)).join(""),
        ) +
        banh(aR[0] + 3, aR[1] - 8, 12) +
        HUM.arm(k, "aR", 258, 270, ...aR, 33, C.m, C.s, C.L, 0.74, 1.15) +
        P("M184 252L172 304L196 306L204 256Z", "#fff", C.L, 4) +
        P("M181 266L202 270M178 280L200 284M175 294L198 298", "none", C.k, 5.5, ' style="stroke-linecap:butt"') +
        P("M150 240C172 262 228 262 250 240", "none", C.L, 22) +
        P("M150 240C172 262 228 262 250 240", "none", "#fff", 14) +
        P("M150 240C172 262 228 262 250 240", "none", C.k, 14, ' stroke-dasharray="7 9" style="stroke-linecap:butt"') +
        head(
          200,
          244,
          1.02,
          [-1, 1]
            .map(
              (i) => El(i * 61, -54, 9, 12, C.s, ` stroke="${C.L}" stroke-width="4"`) + El(i * 62, -38, 5, 5, "#5FAE8E", ` stroke="${C.L}" stroke-width="2.5"`),
            )
            .join("") +
            form("h", "M0 -120C44 -120 58 -92 60 -62C70 -30 44 0 0 0C-44 0 -70 -30 -60 -62C-58 -92 -44 -120 0 -120Z", C.s, C.L, El(-62, -44, 24, 64, C.s2)) +
            form(
              "hr",
              "M-60 -58C-66 -120 66 -120 60 -58C54 -76 36 -90 0 -94C-36 -90 -54 -76 -60 -58Z",
              C.hair,
              C.L,
              P("M0 -96V-130M-26 -88C-22 -96 -14 -104 -8 -106M28 -88C24 -96 16 -104 10 -106", "none", C.hair2, 4),
            ) +
            face({
              L: C.L,
              ex: 26,
              ey: -60,
              rx: 6.5,
              ry: 8,
              bx: 42,
              byy: -36,
              br: 13,
              bh: 17,
              bw: 11,
              bs: 5,
              bc: C.hair2,
              my: -27,
              ms: 1,
              mlw: 4,
              sw: 5,
              pre:
                P("M-42 -62l-9 -4M-42 -56l-10 1M42 -62l9 -4M42 -56l10 1", "none", C.s2, 3.5) +
                P("M-27 -34C-31 -28 -30 -22 -27 -18M27 -34C31 -28 30 -22 27 -18", "none", C.s2, 3.5) +
                P("M-6 -46C-6 -40 6 -40 6 -46", "none", C.s2, 4.5),
            }) +
            form(
              "n",
              "M-112 -84C-66 -112 -24 -160 0 -180C24 -160 66 -112 112 -84C60 -98 -60 -98 -112 -84Z",
              C.hat,
              C.L,
              El(-78, -96, 56, 60, C.hd, ' opacity=".55"') +
                El(30, -132, 14, 26, C.hl, ' transform="rotate(-34 30 -132)"') +
                P("M-88 -104C-40 -118 40 -118 88 -104M-58 -126C-30 -136 30 -136 58 -126M-30 -150C-14 -156 14 -156 30 -150", "none", C.hd, 4),
            ) +
            fx(78, -150),
        ),
    ) + confetti(200, 150)
  );
};
/* ---------- Tiểu Mỹ ---------- */
CAST.my = function (k) {
  const { p, J, P, El, form, face, fx, confetti, root, head, view } = k;
  const C = {
    s: "#FBDCC0",
    s2: "#EDB896",
    L: "#33182A",
    hair: "#2D1E33",
    hair2: "#5F4468",
    st: "#D6457F",
    r: "#EC6446",
    rd: "#C6452C",
    rl: "#FF9072",
    w: "#FFF6E6",
    k: "#3B3350",
    kd: "#2B253C",
    g: "#FFB71B",
    t: "#E3B58A",
  };
  const cup = (x, y, r) =>
    p.bare
      ? ""
      : `<g${J("cp", { transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(${r})` })}>${P("M7 -40L15 -82", "none", C.L, 12)}${P("M7 -40L15 -80", "none", C.st, 6)}${P("M-22 -36H22L16 22H-16Z", C.t, C.L, 4)}${P("M-19 -34H19L18 -20H-18Z", "#FFF3E2")}${[
          [-9, 14],
          [0, 16],
          [9, 13],
          [-5, 6],
          [5, 6],
          [-11, 4],
          [11, 3],
        ]
          .map((q) => El(q[0], q[1], 3.4, 3.4, "#3A1F1A"))
          .join("")}${P("M-26 -38H26", "none", C.L, 11)}${P("M-26 -38H26", "none", "#fff", 5)}</g>`;
  if (view === "nghieng")
    return root(
      450,
      HUM.leg(k, 208, 330, 434, 36, C.kd, C.L) +
        HUM.shoe(k, 210, 449, 1, C.w, C.L, C.g) +
        HUM.leg(k, 190, 330, 434, 38, C.k, C.L) +
        HUM.shoe(k, 192, 449, 1, C.w, C.L, C.g) +
        P("M186 170V206H210V170Z", C.s2, C.L, 4) +
        form(
          "b",
          "M174 202C200 188 226 198 234 226C244 262 244 296 236 322H168C152 290 152 224 174 202Z",
          C.r,
          C.L,
          El(160, 266, 20, 70, C.rd) + El(244, 250, 14, 60, C.w),
        ) +
        P("M166 316H238V336H166Z", C.w, C.L, 4) +
        P("M180 320V332M196 320V332M212 320V332M226 320V332", "none", C.st, 4) +
        HUM.arm(k, "a", 198, 226, 228, 304, 14, 33, C.r, C.s, C.L, 0.9) +
        P("M176 200C190 212 212 210 224 202", "none", C.L, 16) +
        P("M176 200C190 212 212 210 224 202", "none", C.w, 9) +
        head(
          196,
          196,
          0.98,
          P("M-34 -128C-78 -112 -80 -40 -62 0C-44 8 -22 6 -8 -4L-4 -60Z", C.hair, C.L, 4) +
            form("h", SIDEFACE, C.s, C.L, El(-30, -40, 34, 60, C.s2)) +
            form(
              "hr",
              "M46 -108C50 -128 30 -146 0 -146C-46 -146 -70 -110 -68 -60C-66 -34 -60 -10 -50 4C-30 8 -8 4 6 -8C-4 -30 -2 -62 6 -84C22 -84 38 -92 46 -108Z",
              C.hair,
              C.L,
              P("M-44 -96C-40 -114 -22 -128 -2 -130", "none", C.hair2, 6) + P("M10 -90C-4 -66 -6 -30 2 0", "none", C.st, 13),
            ) +
            El(28, -68, 6, 8.5, C.L) +
            El(30, -71, 2.2, 2.6, "#fff") +
            P("M18 -74Q28 -84 39 -76L45 -81", "none", C.L, 4) +
            P("M20 -92L38 -94", "none", C.hair, 5) +
            El(27, -46, 9, 5.5, "#F08A7E", ' opacity=".6"') +
            P("M47 -39C42 -35 36 -34 30 -37", "none", C.L, 3.5) +
            El(-2, -38, 5, 5, C.g, ` stroke="${C.L}" stroke-width="2.5"`),
        ),
    );
  const aL = [122 + p.aLx, 300 + p.aLy, 8 + p.aLb],
    aR = [288 + p.aRx, 262 + p.aRy, 58 + p.aRb];
  return (
    root(
      450,
      [-1, 1]
        .map(
          (i) =>
            P(`M${200 + i * 4} 320H${200 + i * 48}L${200 + i * 46} 434H${200 + i * 8}Z`, i < 0 ? C.kd : C.k, C.L, 4) +
            HUM.shoe(k, 200 + i * 27, 449, i, C.w, C.L, C.g),
        )
        .join("") +
        head(200, 196, 0.98, P("M-62 -84C-76 -40 -70 -10 -60 2C-30 10 30 10 52 6C66 -20 68 -50 62 -84Z", C.hair, C.L, 4)).replace(
          'data-j="head"',
          'data-j="headb"',
        ) +
        (J("headb", {
          transform: `translate(${Math.round((200 + p.hx) * 10) / 10} ${Math.round((196 + p.hy) * 10) / 10}) rotate(${Math.round(p.hr * 10) / 10})`,
        }),
        "") +
        P("M187 168V208H213V168Z", C.s2, C.L, 4) +
        HUM.arm(k, "aL", 152, 228, ...aL, 33, C.rd, C.s, C.L, 0.92) +
        form(
          "b",
          "M172 200C146 206 138 228 140 254L146 322H254L260 254C262 228 254 206 228 200C212 210 188 210 172 200Z",
          C.r,
          C.L,
          El(142, 268, 20, 70, C.rd) +
            P("M180 200L188 326H212L220 200Z", C.w) +
            P("M180 200L188 326M220 200L212 326", "none", C.L, 4) +
            El(250, 230, 14, 20, C.rl, ' opacity=".7"'),
        ) +
        P("M144 314H190V336H150ZM210 314H256L250 336H210Z", C.w, C.L, 4) +
        P("M158 319V331M172 319V331M224 319V331M240 319V331", "none", C.st, 4) +
        P("M156 256H172M158 264H172", "none", C.w, 3.5) +
        P("M168 200C178 216 190 220 196 220M232 200C222 216 210 220 204 220", "none", C.L, 16) +
        P("M168 200C178 216 190 220 196 220M232 200C222 216 210 220 204 220", "none", C.w, 9) +
        cup(aR[0] + 4, aR[1] + 2, 6) +
        HUM.arm(k, "aR", 248, 228, ...aR, 33, C.r, C.s, C.L, 0.92) +
        head(
          200,
          196,
          0.98,
          form("h", "M-54 -84C-54 -130 54 -130 54 -84C56 -48 34 -22 8 -5Q0 0 -8 -5C-34 -22 -56 -48 -54 -84Z", C.s, C.L, El(-54, -56, 20, 60, C.s2)) +
            form(
              "hr",
              "M-50 -64C-46 -78 -36 -88 -20 -88C6 -88 34 -98 44 -112C54 -100 54 -80 54 -66C60 -40 58 -14 50 6C62 6 70 0 74 -8C84 -60 80 -110 52 -132C24 -152 -30 -150 -54 -128C-80 -104 -84 -50 -74 -6C-68 2 -60 4 -54 2C-58 -20 -58 -44 -50 -64Z",
              C.hair,
              C.L,
              P("M-48 -100C-38 -122 -14 -132 12 -130", "none", C.hair2, 6) + P("M50 -108C66 -80 66 -30 58 10", "none", C.st, 13),
            ) +
            face({
              L: C.L,
              ex: 24,
              ey: -60,
              rx: 7,
              ry: 9.5,
              bx: 35,
              byy: -39,
              br: 10,
              bh: 21,
              bd: "M-10 1L10 -1",
              bs: 5,
              bc: C.hair,
              my: -24,
              ms: 0.8,
              mlw: 3.5,
              lash: 7,
              sw: 4,
              pre: P("M-3 -43Q0 -39 4 -43", "none", C.s2, 4) + El(18, -32, 1.6, 1.6, C.L),
            }) +
            fx(66, -146),
        ),
    ) + confetti(200, 150)
  );
};
export { draw, Z, FACE, TRAIT, CAST };
