/** Chỉ nhận đường dẫn trong trang, tránh bị lái sang trang ngoài. */
export function safeRedirect(raw: string | null | undefined, fallback = "/learn") {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (raw === "/") return fallback;
  return raw.replace(/^\/(vi|en)(?=\/|$)/, "") || fallback;
}

const LEAVE = "la_forget_on_close";

/** Bỏ chọn “Ghi nhớ”: phiên chỉ sống tới khi đóng trình duyệt. */
export function rememberSession(remember: boolean) {
  if (remember) localStorage.removeItem(LEAVE);
  else {
    localStorage.setItem(LEAVE, "1");
    sessionStorage.setItem(LEAVE, "1");
  }
}

export const sessionForgotten = () =>
  localStorage.getItem(LEAVE) === "1" && sessionStorage.getItem(LEAVE) !== "1";

export const clearForget = () => localStorage.removeItem(LEAVE);
