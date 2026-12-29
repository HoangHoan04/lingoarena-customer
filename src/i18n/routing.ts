import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

/** Giao diện mới có tiếng Việt. Dịch xong tiếng Anh thì thêm lại "en" và bỏ chuyển hướng /en trong next.config.ts. */
export const routing = defineRouting({
  locales: ["vi"],
  defaultLocale: "vi",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
});

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
