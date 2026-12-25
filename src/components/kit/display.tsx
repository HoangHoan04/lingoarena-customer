import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export type Tone = "brand" | "ok" | "bad" | "gold" | "plum" | "violet" | "amber" | "mute" | "out";

export const TONE: Record<Tone, string> = {
  brand: "bg-brand-soft text-brand",
  ok: "bg-ok-soft text-ok",
  bad: "bg-bad-soft text-bad",
  gold: "bg-gold-soft text-gold-deep",
  plum: "bg-plum-soft text-plum",
  violet: "bg-violet-soft text-violet",
  amber: "bg-amber-soft text-amber",
  mute: "bg-line-2 text-ink-2",
  out: "border border-line text-ink-2",
};

export const SOLID: Record<Exclude<Tone, "mute" | "out">, string> = {
  brand: "bg-brand text-on-brand",
  ok: "bg-ok text-on-brand",
  bad: "bg-bad text-on-brand",
  gold: "bg-gold text-ink-fixed",
  plum: "bg-plum text-on-brand",
  violet: "bg-violet text-on-brand",
  amber: "bg-amber text-on-brand",
};

export function Chip({
  tone = "brand",
  icon: Icon,
  className,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 h-6.5 rounded-[8px] text-[13px] font-semibold whitespace-nowrap flex-none", TONE[tone], className)}>
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </span>
  );
}

export function Card({
  className,
  children,
  as: As = "section",
  ...rest
}: {
  className?: string;
  children: ReactNode;
  as?: "section" | "div" | "article" | "aside";
  id?: string;
  "aria-label"?: string;
}) {
  return (
    <As className={cn("bg-surface rounded-[20px] p-5 sm:p-6 border border-line-2", className)} {...rest}>
      {children}
    </As>
  );
}

export function H1({ className, children }: { className?: string; children: ReactNode }) {
  return <h1 className={cn("font-heading tracking-[-0.01em] text-balance text-[28px] sm:text-[32px] font-extrabold leading-[1.2]", className)}>{children}</h1>;
}
export function H2({ className, children, id }: { className?: string; children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className={cn("font-heading tracking-[-0.01em] text-balance text-[22px] font-bold leading-[1.25]", className)}>
      {children}
    </h2>
  );
}
export function H3({ className, children }: { className?: string; children: ReactNode }) {
  return <h3 className={cn("text-base font-semibold leading-[1.4]", className)}>{children}</h3>;
}
export function P({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn("text-[15px] leading-[1.6] text-ink-2 text-pretty", className)}>{children}</p>;
}

const BAR = {
  brand: "bg-brand",
  gold: "bg-gold",
  ok: "bg-ok",
  bad: "bg-bad",
  plum: "bg-plum",
  violet: "bg-violet",
  amber: "bg-amber",
};
export type BarTone = keyof typeof BAR;

export function Bar({
  value,
  tone = "brand",
  h = 8,
  label,
  className,
}: {
  value: number;
  tone?: BarTone;
  h?: number;
  label?: string;
  className?: string;
}) {
  const pc = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <span
      role="progressbar"
      aria-valuenow={pc}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || "Tiến độ"}
      className={cn("block w-full rounded-full bg-line overflow-hidden", className)}
      style={{ height: h }}
    >
      <span className={cn("block h-full rounded-full transition-[width] duration-500", BAR[tone])} style={{ width: `${pc}%` }} />
    </span>
  );
}

/** Nét tuyến và ga dừng: dấu hiệu nhận diện, dùng cho tiến độ theo bước. */
export function RouteLine({
  total,
  current,
  tone = "brand",
  dot = 14,
  thickness = 5,
  className,
}: {
  total: number;
  current: number;
  tone?: BarTone;
  dot?: number;
  thickness?: number;
  className?: string;
}) {
  const n = Math.max(1, total);
  return (
    <span
      role="img"
      aria-label={`Bước ${Math.min(current + 1, n)} trên ${n}`}
      className={cn("flex items-center w-full", className)}
    >
      {Array.from({ length: n }, (_, i) => {
        const done = i < current;
        const cur = i === current;
        const z = cur ? dot + 6 : dot;
        return (
          <span key={i} className={cn("flex items-center", i < n - 1 && "min-w-0 flex-1")}>
            <span
              className={cn("block rounded-full flex-none", done ? BAR[tone] : "bg-surface border-mute")}
              style={{
                width: z,
                height: z,
                ...(done ? {} : { borderWidth: cur ? 4 : 3, borderStyle: "solid" }),
                ...(cur ? ({ borderColor: `var(--${tone})` } as CSSProperties) : {}),
              }}
            />
            {i < n - 1 && (
              <span className={cn("block min-w-0 flex-1", done ? BAR[tone] : "bg-mute")} style={{ height: thickness }} />
            )}
          </span>
        );
      })}
    </span>
  );
}

const AV_TONES: Tone[] = ["violet", "ok", "amber", "plum", "brand"];

export function initials(name?: string | null) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Av({
  name,
  src,
  size = 40,
  tone,
  className,
}: {
  name?: string | null;
  src?: string | null;
  size?: number;
  tone?: Tone;
  className?: string;
}) {
  const sum = [...(name || "")].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className={cn("flex items-center justify-center rounded-full flex-none overflow-hidden font-bold", TONE[tone || AV_TONES[sum % AV_TONES.length]], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function KV({ rows }: { rows: Array<[ReactNode, ReactNode]> }) {
  return (
    <dl className="flex flex-col text-[15px]">
      {rows.map(([k, v], i) => (
        <div key={i} className={cn("flex items-center justify-between items-start gap-4 py-3", i < rows.length - 1 && "border-b border-line-2")}>
          <dt className="text-ink-3 flex-none">{k}</dt>
          <dd className="text-right font-medium leading-[1.5]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const TEXT: Partial<Record<Tone, string>> = {
  brand: "text-brand",
  ok: "text-ok",
  bad: "text-bad",
  plum: "text-plum",
  violet: "text-violet",
  amber: "text-amber",
  gold: "text-gold-deep",
};

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="flex flex-col gap-1.5 bg-surface rounded-[16px] p-4 sm:p-5 border border-line-2">
      <span className="text-sm text-ink-3">{label}</span>
      <span className={cn("font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[28px] font-extrabold leading-[1.1]", tone && TEXT[tone])}>{value}</span>
      {hint && <span className="text-[13px] text-ink-3 leading-[1.5]">{hint}</span>}
    </div>
  );
}

export function IconTile({
  icon: Icon,
  tone = "brand",
  size = 42,
  className,
}: {
  icon: LucideIcon;
  tone?: Tone;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("flex items-center justify-center flex-none", TONE[tone], className)}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.29) }}
    >
      <Icon size={Math.round(size * 0.48)} aria-hidden />
    </span>
  );
}

export function ListRow({
  icon,
  tone = "brand",
  title,
  desc,
  right,
  href,
  onClick,
  className,
}: {
  icon?: LucideIcon;
  tone?: Tone;
  title: ReactNode;
  desc?: ReactNode;
  right?: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const inner = (
    <>
      {icon && <IconTile icon={icon} tone={tone} />}
      <span className="flex flex-col gap-0.75 min-w-0 flex-1 text-left">
        <span className="text-[15px] font-semibold leading-[1.4]">{title}</span>
        {desc && <span className="text-[13px] text-ink-3 leading-[1.5]">{desc}</span>}
      </span>
      {right}
    </>
  );
  const cls = cn("flex items-center gap-3.5 py-3.5 no-underline text-ink w-full [&:not(:last-child)]:border-b border-line-2", className);
  if (href)
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className={cls}>{inner}</div>;
}

/** Sóng âm minh họa lúc phát hoặc thu. `levels` là mức thật 0..1 nếu có. */
export function Wave({
  bars = 28,
  tone = "brand",
  h = 36,
  done = 0.4,
  levels,
  className,
}: {
  bars?: number;
  tone?: BarTone;
  h?: number;
  done?: number;
  levels?: number[];
  className?: string;
}) {
  return (
    <span aria-hidden className={cn("flex items-center justify-between gap-0.75 min-w-0 flex-1 overflow-hidden", className)} style={{ height: h }}>
      {Array.from({ length: bars }, (_, i) => {
        const v = levels
          ? 4 + Math.min(1, levels[Math.floor((i / bars) * levels.length)] || 0) * (h - 4)
          : 6 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * (h - 6);
        return (
          <span
            key={i}
            className={cn("w-1 rounded-[4px] flex-none", i < bars * done ? BAR[tone] : "bg-mute")}
            style={{ height: Math.round(v) }}
          />
        );
      })}
    </span>
  );
}

/** Chữ Hán kèm pinyin bằng thẻ ruby. */
export function Hanzi({
  text,
  pinyin,
  size = 40,
  className,
}: {
  text: string;
  pinyin?: string | null;
  size?: number;
  className?: string;
}) {
  if (!pinyin)
    return (
      <span lang="zh-Hans" className={cn("font-hanzi font-medium leading-[1.5]", className)} style={{ fontSize: size }}>
        {text}
      </span>
    );
  return (
    <ruby lang="zh-Hans" className={cn("font-hanzi font-medium leading-[1.7]", className)} style={{ fontSize: size }}>
      {text}
      <rt className="font-normal text-ink-2" style={{ fontSize: Math.max(13, Math.round(size * 0.4)) }}>
        {pinyin}
      </rt>
    </ruby>
  );
}

export function Notice({
  tone = "gold",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" className={cn("flex items-center flex-wrap gap-3 p-4 rounded-[16px]", TONE[tone], className)}>
      {Icon && <Icon size={20} className="flex-none" aria-hidden />}
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        {title && <span className="text-[15px] font-semibold leading-[1.45]">{title}</span>}
        {children && <div className="text-sm leading-[1.5]">{children}</div>}
      </div>
      {action}
    </div>
  );
}
