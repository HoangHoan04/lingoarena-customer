import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

/** Trang cần đăng nhập. Trang luyện thi (/practice/toeic…) và từ vựng vẫn xem được khi chưa đăng nhập. */
const PROTECTED_PREFIXES = [
  "/learn",
  "/start/finish",
  "/placement-test/run",
  "/placement-test/result",
  "/review",
  "/league",
  "/quests",
  "/achievements",
  "/streak",
  "/shop",
  "/friends",
  "/u",
  "/path",
  "/arena",
  "/profile",
  "/classes",
  "/notifications",
  "/checkout",
  "/orders",
  "/support/tickets",
  "/practice/history",
  "/practice/attempts",
  "/practice/pronunciation",
  "/writing/submissions",
];

const EXAM_LOBBIES = ["toeic", "ielts", "vstep", "aptis", "hsk"];

function isProtectedPath(pathname: string) {
  if (PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }
  const practice = pathname.match(/^\/practice\/([^/]+)(\/.*)?$/);
  if (practice) return !EXAM_LOBBIES.includes(practice[1]) || Boolean(practice[2]);
  return /^\/courses\/.+\/learn(\/|$)/.test(pathname);
}

export function proxy(request: NextRequest) {
  // wait-on + Cursor port-forward poll HEAD /. Don't run the full i18n
  // render path for those probes — a 404 here retries forever and floods logs.
  // Chỉ trang chủ: các địa chỉ khác phải trả đúng mã 404 cho máy tìm kiếm.
  if (request.method === "HEAD" && request.nextUrl.pathname === "/") {
    return new NextResponse(null, { status: 200 });
  }

  const { pathname } = request.nextUrl;
  const pathnameLocaleSegment = routing.locales.find(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`,
  );

  const pathnameWithoutLocale = pathnameLocaleSegment
    ? pathname.replace(new RegExp(`^\\/${pathnameLocaleSegment}`), "") || "/"
    : pathname;

  const token = request.cookies.get("token")?.value;

  const isAuthPath =
    pathnameWithoutLocale.startsWith("/login") ||
    pathnameWithoutLocale.startsWith("/register") ||
    pathnameWithoutLocale.startsWith("/forgot-password");

  if (isProtectedPath(pathnameWithoutLocale) && !token) {
    const redirectPath = pathnameLocaleSegment
      ? `/${pathnameLocaleSegment}/login`
      : "/login";
    const url = new URL(redirectPath, request.url);
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // Đã đăng nhập thì trang chủ và trang đăng nhập đều dẫn về đường học
  if ((isAuthPath || pathnameWithoutLocale === "/") && token) {
    const target = isAuthPath ? request.nextUrl.searchParams.get("redirect") : null;
    const safe = target?.startsWith("/") && !target.startsWith("//") ? target : null;
    const prefix = pathnameLocaleSegment ? `/${pathnameLocaleSegment}` : "";
    return NextResponse.redirect(new URL(safe ?? `${prefix}/learn`, request.url));
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: [
    "/((?!api|og/|_next/static|_next/image|images|icons|hanzi/|characters/|stories/|favicon.ico|manifest.webmanifest|manifest.json|robots.txt|sitemap.xml|sw.js|icon.svg).*)",
  ],
};
