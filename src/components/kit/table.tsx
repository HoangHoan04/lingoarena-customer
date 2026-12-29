import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type Column = { label: ReactNode; width?: number; align?: "left" | "center" | "right" };

export function Table({
  columns,
  rows,
  minWidth = 560,
  caption,
  plainFirst,
  className,
}: {
  columns: Column[];
  rows: ReactNode[][];
  minWidth?: number;
  caption?: string;
  plainFirst?: boolean;
  className?: string;
}) {
  const al = { left: "text-left", center: "text-center", right: "text-right" };
  return (
    <div className={cn("relative overflow-x-auto", className)}>
      <table className="w-full text-sm" style={{ minWidth }}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={i}
                scope="col"
                style={c.width ? { width: `${c.width}%` } : undefined}
                className={cn("px-3.5 h-11 text-[13px] font-semibold text-ink-3 border-b border-line whitespace-nowrap", al[c.align || "left"])}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="[&:not(:last-child)>*]:border-b [&>*]:border-line-2">
              {r.map((x, i) =>
                i === 0 && !plainFirst ? (
                  <th key={i} scope="row" className="px-3.5 py-3 font-semibold text-left leading-[1.45]">
                    {x}
                  </th>
                ) : (
                  <td key={i} className={cn("px-3.5 py-3 leading-[1.45] text-ink-2", al[columns[i]?.align || "left"])}>
                    {x}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
