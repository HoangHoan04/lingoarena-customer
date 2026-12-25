"use client";

import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { CircleAlert, Eye, EyeOff, type LucideIcon } from "lucide-react";
import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

type Common = {
  label: string;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string | null;
  icon?: LucideIcon;
  wrapClassName?: string;
};

const box = (err?: string | null) =>
  cn(
    "w-full px-3.5 rounded-[12px] text-base sm:text-[15px] bg-surface text-ink placeholder:text-ink-3 transition-colors",
    "focus:outline-2 focus:outline-offset-0 focus:outline-brand",
    err ? "border-2 border-bad" : "border border-line",
    "disabled:cursor-not-allowed disabled:bg-ground disabled:text-ink-3",
  );

function Shell({
  id,
  label,
  hideLabel,
  required,
  hint,
  error,
  icon: Icon,
  wrapClassName,
  children,
}: Common & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0 w-full", wrapClassName)}>
      <label htmlFor={id} className={cn("text-sm font-semibold", hideLabel && "sr-only")}>
        {label}
        {required && <span className="text-bad"> *</span>}
      </label>
      <div className="relative flex items-center w-full">
        {Icon && <Icon size={18} aria-hidden className="absolute left-3.5 text-ink-3 pointer-events-none" />}
        {children}
      </div>
      {error ? (
        <p id={`${id}-msg`} role="alert" className="flex items-center gap-1.5 text-[13px] text-bad leading-[1.5]">
          <CircleAlert size={15} className="flex-none" aria-hidden />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-[13px] text-ink-3 leading-[1.5]">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function Field({
  label,
  hideLabel,
  hint,
  error,
  icon,
  wrapClassName,
  className,
  type = "text",
  ref,
  ...rest
}: Common & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const auto = useId();
  const id = rest.id || auto;
  const [show, setShow] = useState(false);
  const pw = type === "password";
  return (
    <Shell {...{ id, label, hideLabel, hint, error, icon, wrapClassName }} required={rest.required}>
      <input
        {...rest}
        ref={ref}
        id={id}
        type={pw && show ? "text" : type}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(box(error), "h-12", icon && "pl-10.5", pw && "pr-12", className)}
      />
      {pw && (
        <button
          type="button"
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          onClick={() => setShow((v) => !v)}
          className="absolute right-0.5 flex items-center justify-center size-11 flex-none text-ink-3"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </Shell>
  );
}

export function Area({
  label,
  hideLabel,
  hint,
  error,
  icon,
  wrapClassName,
  className,
  ref,
  ...rest
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const auto = useId();
  const id = rest.id || auto;
  return (
    <Shell {...{ id, label, hideLabel, hint, error, icon, wrapClassName }} required={rest.required}>
      <textarea
        {...rest}
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(box(error), "min-h-27.5 py-3 leading-[1.6] resize-y", className)}
      />
    </Shell>
  );
}

export function Select({
  label,
  hideLabel,
  hint,
  error,
  icon,
  wrapClassName,
  className,
  options,
  placeholder,
  ref,
  ...rest
}: Common &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: Array<{ value: string; label: string }>;
    placeholder?: string;
    ref?: Ref<HTMLSelectElement>;
  }) {
  const auto = useId();
  const id = rest.id || auto;
  return (
    <Shell {...{ id, label, hideLabel, hint, error, icon, wrapClassName }} required={rest.required}>
      <select
        {...rest}
        ref={ref}
        id={id}
        aria-invalid={!!error}
        className={cn(box(error), "h-12", icon && "pl-10.5", className)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        "flex items-center w-11.5 h-7 p-0.75 rounded-full flex-none transition-colors disabled:opacity-50 relative after:absolute after:-inset-2",
        checked ? "bg-brand" : "bg-mute",
      )}
    >
      <span className={cn("size-5.5 flex-none rounded-full bg-white transition-transform", checked && "translate-x-4.5")} />
    </button>
  );
}

export function ToggleRow({
  title,
  desc,
  ...t
}: { title: string; desc?: ReactNode } & Omit<Parameters<typeof Toggle>[0], "label">) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 [&:not(:last-child)]:border-b border-line-2">
      <div className="flex flex-col gap-1 min-w-0 flex-1">
        <span className="text-[15px] font-semibold">{title}</span>
        {desc && <span className="text-[13px] text-ink-3 leading-[1.5]">{desc}</span>}
      </div>
      <Toggle label={title} {...t} />
    </div>
  );
}

export type Opt<T extends string = string> = { value: T; label: ReactNode; href?: string };

/** Dải tab gạch chân. Mục có `href` thì chuyển trang. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  tone = "brand",
  label = "Mục",
  className,
}: {
  items: Opt<T>[];
  value: T;
  onChange?: (v: T) => void;
  tone?: "brand" | "plum";
  label?: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex items-center gap-1 border-b border-line overflow-x-auto no-scrollbar", className)}>
      {items.map((t) => {
        const on = t.value === value;
        const cls = cn(
          "flex items-center h-11 px-3.5 text-[15px] whitespace-nowrap no-underline flex-none border-b-3",
          on
            ? tone === "plum"
              ? "font-semibold text-plum border-plum"
              : "font-semibold text-brand border-brand"
            : "font-medium text-ink-2 border-transparent hover:text-ink",
        );
        return t.href ? (
          <Link key={t.value} href={t.href} className={cls} aria-current={on ? "page" : undefined}>
            {t.label}
          </Link>
        ) : (
          <button key={t.value} type="button" className={cls} aria-pressed={on} onClick={() => onChange?.(t.value)}>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}

export function Pills<T extends string>({
  items,
  value,
  onChange,
  label = "Lọc",
  className,
}: {
  items: Opt<T>[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex items-center flex-wrap gap-2", className)}>
      {items.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={t.value === value}
          onClick={() => onChange(t.value)}
          className={cn(
            "h-10 px-3.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors",
            t.value === value ? "bg-ink text-surface border border-ink" : "bg-surface text-ink-2 border border-line hover:bg-ground",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label = "Chọn",
  className,
}: {
  items: Opt<T>[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex items-center gap-1 p-1 rounded-[12px] bg-line-2 w-full", className)}>
      {items.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={t.value === value}
          onClick={() => onChange(t.value)}
          className={cn(
            "min-w-0 flex-1 h-10 px-2 rounded-[9px] text-sm font-semibold whitespace-nowrap transition-colors",
            t.value === value ? "bg-surface text-ink" : "bg-transparent text-ink-2",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
