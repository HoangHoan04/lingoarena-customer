"use client";

import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const KIND = {
  pri: "bg-brand text-on-brand hover:bg-brand-hover",
  gold: "bg-gold text-ink-fixed hover:brightness-95",
  sec: "bg-surface text-ink border border-line hover:bg-ground",
  gho: "bg-brand-soft text-brand hover:brightness-95",
  txt: "bg-transparent text-brand hover:bg-brand-soft",
  bad: "bg-bad text-on-brand hover:brightness-95",
  badt: "bg-bad-soft text-bad hover:brightness-95",
  ok: "bg-ok text-on-brand hover:brightness-95",
  plum: "bg-plum text-on-brand hover:brightness-95",
  night: "bg-night text-on-night hover:brightness-125",
} as const;

export type BtnKind = keyof typeof KIND;

export type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  kind?: BtnKind;
  size?: 40 | 44 | 48 | 56;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  block?: boolean;
  loading?: boolean;
  href?: string;
  external?: boolean;
  type?: "button" | "submit";
  children?: ReactNode;
};

/** Nút của hệ thống thiết kế. Có `href` thì thành liên kết. */
export function Btn({
  kind = "pri",
  size = 48,
  icon: Icon,
  iconRight: IconRight,
  block,
  loading,
  href,
  external,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: BtnProps) {
  const small = size < 44;
  const cls = cn(
    "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap no-underline select-none transition active:translate-y-px",
    "disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    size === 40 && "h-10 px-3.5 rounded-[10px] text-sm",
    size === 44 && "h-11 px-4 rounded-[12px] text-[15px]",
    size === 48 && "h-12 px-5 rounded-[14px] text-base",
    size === 56 && "h-14 px-6 rounded-[16px] text-[17px]",
    block && "w-full",
    KIND[kind],
    className,
  );
  const inner = (
    <>
      {loading ? (
        <LoaderCircle className="animate-spin" size={small ? 16 : 20} aria-hidden />
      ) : (
        Icon && <Icon size={small ? 16 : 20} className="flex-none" aria-hidden />
      )}
      {children}
      {IconRight && <IconRight size={small ? 16 : 20} className="flex-none" aria-hidden />}
    </>
  );
  if (href && !disabled) {
    if (external || /^(https?:|mailto:|tel:)/.test(href)) {
      return (
        <a href={href} className={cls} target={/^http/.test(href) ? "_blank" : undefined} rel="noreferrer">
          {inner}
        </a>
      );
    }
    return (
      <Link href={href} className={cls} onClick={rest.onClick as never} aria-label={rest["aria-label"]}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} {...rest}>
      {inner}
    </button>
  );
}

/** Nút chỉ có biểu tượng, luôn cần nhãn đọc được. */
export function IconBtn({
  icon: Icon,
  label,
  href,
  size = 44,
  iconSize = 20,
  outlined,
  className,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: LucideIcon;
  label: string;
  href?: string;
  size?: 36 | 40 | 44 | 52 | 64;
  iconSize?: number;
  outlined?: boolean;
}) {
  const cls = cn(
    "inline-flex items-center justify-center rounded-[12px] flex-none no-underline transition text-ink-2 hover:bg-line-2 disabled:cursor-not-allowed disabled:opacity-40",
    { 36: "size-9", 40: "size-10", 44: "size-11", 52: "size-13", 64: "size-16" }[size],
    outlined && "bg-surface text-ink border border-line hover:bg-ground",
    className,
  );
  if (href) {
    return (
      <Link href={href} aria-label={label} title={label} className={cls}>
        <Icon size={iconSize} aria-hidden />
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} title={label} className={cls} {...rest}>
      <Icon size={iconSize} aria-hidden />
    </button>
  );
}
