"use client";

import { cn } from "@/lib/utils";
import { useRef } from "react";

/** Sáu ô nhập mã. Dán cả mã một lần cũng được; đủ 6 số thì gọi onComplete. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  error,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  error?: boolean;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const put = (next: string, focusAt: number) => {
    const v = next.slice(0, 6);
    onChange(v);
    refs.current[Math.min(focusAt, 5)]?.focus();
    if (v.length === 6) onComplete?.(v);
  };
  return (
    <div role="group" aria-label="Mã 6 số" className="flex items-center gap-2 sm:gap-2.5">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Số thứ ${i + 1}`}
          aria-invalid={error}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          disabled={disabled}
          value={value[i] ?? ""}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            if (!digits) return;
            if (digits.length > 2) return put(digits, digits.length);
            const d = digits[digits.length - 1];
            put(value.slice(0, i) + d + value.slice(i + 1), i + 1);
          }}
          onPaste={(e) => {
            e.preventDefault();
            const digits = e.clipboardData.getData("text").replace(/\D/g, "");
            if (digits) put(digits, digits.length);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              const at = value[i] ? i : i - 1;
              if (at < 0) return;
              onChange(value.slice(0, at) + value.slice(at + 1));
              refs.current[at]?.focus();
            }
            if (e.key === "ArrowLeft") refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight") refs.current[i + 1]?.focus();
          }}
          className={cn(
            "min-w-0 flex-1 w-0 h-14 sm:h-15 rounded-[14px] text-center font-heading tracking-[-0.01em] text-balance text-[26px] font-bold bg-surface text-ink focus:outline-2 focus:outline-brand",
            error ? "border-2 border-bad" : "border border-line",
          )}
        />
      ))}
    </div>
  );
}
