"use client";

import { getSocialAuthUrl } from "@/lib/auth";

/** Facebook ẩn cho tới khi đặt NEXT_PUBLIC_LOGIN_FACEBOOK=true (v1.1). */
const PROVIDERS = [
  { id: "google" as const, mark: "G", label: "Tiếp tục với Google", on: true },
  {
    id: "facebook" as const,
    mark: "f",
    label: "Tiếp tục với Facebook",
    on: process.env.NEXT_PUBLIC_LOGIN_FACEBOOK === "true",
  },
];

export const REDIRECT_KEY = "la_after_login";

export function SocialLogin({ redirect }: { redirect?: string }) {
  return (
    <>
      <div className="flex flex-col gap-2.5">
        {PROVIDERS.filter((p) => p.on).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              if (redirect) sessionStorage.setItem(REDIRECT_KEY, redirect);
              window.location.href = getSocialAuthUrl(p.id);
            }}
            className="flex items-center justify-center gap-2.5 h-12 rounded-[14px] border border-line bg-surface hover:bg-ground text-ink text-[15px] font-semibold"
          >
            <span className="font-heading tracking-[-0.01em] text-balance text-lg font-extrabold" aria-hidden>
              {p.mark}
            </span>
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-sm text-ink-3">
        <span className="min-w-0 flex-1 h-px bg-line" />
        hoặc dùng email
        <span className="min-w-0 flex-1 h-px bg-line" />
      </div>
    </>
  );
}
