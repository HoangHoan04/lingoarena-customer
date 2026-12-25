import { appApi, meApi } from "@/services/v2";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function key(base64: string) {
  const s = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export type PushOutcome = "on" | "denied" | "unsupported" | "off-server";

/** Xin quyền thông báo và đăng ký với máy chủ. Chỉ gọi sau khi người dùng bấm nút. */
export async function enablePush(): Promise<PushOutcome> {
  if (!pushSupported()) return "unsupported";
  const { push } = await appApi.config();
  if (!push?.publicKey) return "off-server";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(push.publicKey) }));
  await meApi.subscribePush(sub.toJSON());
  return "on";
}

export async function disablePush() {
  if (!pushSupported()) return;
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (!sub) return;
  await meApi.unsubscribePush(sub.endpoint).catch(() => {});
  await sub.unsubscribe();
}
