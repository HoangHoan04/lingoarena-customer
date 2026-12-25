import { cn } from "@/lib/utils";

/** Chữ Việt lẫn chữ Hán: phần chữ Hán dùng đúng phông và khai báo ngôn ngữ. */
export function Mixed({ children, className }: { children?: string | null; className?: string }) {
  if (!children) return null;
  if (!/[\u3400-\u9fff]/.test(children)) return <span className={className}>{children}</span>;
  return (
    <span className={className}>
      {children.split(/([\u3400-\u9fff，。！？、；：]+)/).map((part, i) =>
        i % 2 ? (
          <span key={i} lang="zh-Hans" className={cn("font-hanzi")}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}
