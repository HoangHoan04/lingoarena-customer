/** Biểu tượng trên thẻ trình duyệt theo kiểu đã đổi trong cửa hàng. Nhớ trên máy để hiện ngay khi mở trang. */
const KEY = "la-app-icon";
const BG: Record<string, string> = { navy: "#2b417e", gold: "#ffb71b", plum: "#8c2f5e", jade: "#0b7264", light: "#ffffff", dark: "#17203a" };

export function applyAppIcon() {
  const v = localStorage.getItem(KEY);
  const bg = v && v !== "navy" ? BG[v] : undefined;
  let el = document.querySelector<HTMLLinkElement>("link[data-app-icon]");
  if (!bg) return el?.remove();
  const line = v === "light" || v === "gold" ? "#2b417e" : "#fff";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${bg}"/><path d="M21 15v18a13 13 0 0 0 13 13h6" fill="none" stroke="${line}" stroke-width="8" stroke-linecap="round"/><circle cx="46" cy="46" r="6.5" fill="${v === "gold" ? "#fff" : "#ffb71b"}"/></svg>`;
  if (!el) {
    el = document.createElement("link");
    el.rel = "icon";
    el.type = "image/svg+xml";
    el.dataset.appIcon = "";
    document.head.append(el);
  }
  el.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function setAppIcon(variant?: string) {
  if (variant) localStorage.setItem(KEY, variant);
  else localStorage.removeItem(KEY);
  applyAppIcon();
}
