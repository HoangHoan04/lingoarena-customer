import { cn } from "@/lib/utils";

/** Logo: nét tuyến chữ L đi tới ga vàng. */
export function Logo({
  size = 30,
  text = true,
  className,
}: {
  size?: number;
  text?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5 text-ink", className)}>
      <svg
        role={text ? undefined : "img"}
        aria-hidden={text || undefined}
        aria-label={text ? undefined : "LingoArena"}
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="flex-none"
      >
        <path d="M7 4v14a8 8 0 0 0 8 8h5" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        <circle cx="25" cy="26" r="4.5" fill="var(--gold)" />
      </svg>
      {text && (
        <span className="font-heading tracking-[-0.01em] text-balance font-extrabold whitespace-nowrap" style={{ fontSize: Math.round(size * 0.73) }}>
          LingoArena
        </span>
      )}
    </span>
  );
}
