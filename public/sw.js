/* LingoArena service worker: giữ khung ứng dụng khi mất mạng và nhận thông báo đẩy. */
const V = "la-v1";
const STATIC = `${V}-static`;
const PAGES = `${V}-pages`;
const AUTH = "la-auth";
const OFFLINE = "/offline";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.add(OFFLINE))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("la-v") && !k.startsWith(V)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => c.delete(k)));
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Tệp có mã băm trong tên và ảnh tĩnh: lấy bản đã lưu trước
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/images/") || url.pathname.startsWith("/hanzi/")) {
    e.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              e.waitUntil(caches.open(STATIC).then((c) => c.put(request, copy)).then(() => trim(STATIC, 400)));
            }
            return res;
          }),
      ),
    );
    return;
  }
  // Mở trang: luôn thử mạng trước, mất mạng thì dùng bản đã mở lần gần nhất
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected && !url.search) {
            const copy = res.clone();
            e.waitUntil(caches.open(PAGES).then((c) => c.put(url.pathname, copy)).then(() => trim(PAGES, 40)));
          }
          return res;
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match(OFFLINE)) || Response.error()),
    );
  }
});

/** Tín hiệu đẩy không mang nội dung: đọc thông báo mới nhất từ API. */
async function latest() {
  try {
    const saved = await (await caches.open(AUTH)).match("/auth");
    const { api, token } = await saved.json();
    const res = await fetch(`${api}/user/notification/me/pagination`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ skip: 0, take: 1, where: { isUnread: true } }),
    });
    const body = await res.json();
    const n = (Array.isArray(body.data) ? body.data : body.data?.data)?.[0];
    if (n) return { title: n.title, body: n.body || "", url: n.actionUrl || "/notifications", tag: n.id };
  } catch {
    /* hết phiên hoặc mất mạng: dùng câu chung */
  }
  return { title: "LingoArena", body: "Bạn có thông báo mới.", url: "/notifications", tag: "la" };
}

self.addEventListener("push", (e) => {
  e.waitUntil(
    latest().then((n) =>
      self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: "/images/android-chrome-192x192.png", badge: "/images/favicon-32x32.png", data: { url: n.url }, lang: "vi" }),
    ),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let to = "/notifications";
  try {
    const u = new URL(e.notification.data?.url || to, self.location.origin);
    to = u.pathname + u.search;
  } catch {
    /* giữ trang thông báo */
  }
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
      const w = ws[0];
      if (!w) return self.clients.openWindow(to);
      return w.focus().then(() => w.navigate(to).catch(() => self.clients.openWindow(to)));
    }),
  );
});
