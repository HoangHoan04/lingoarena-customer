import { Link } from "@/i18n/routing";
import type { Crumb } from "./JsonLd";

/** Đường dẫn đầu trang công khai. Mục cuối là trang đang xem. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Đường dẫn" className="-mb-2">
      <ol className="flex items-center flex-wrap gap-x-2 text-sm text-ink-3">
        {items.map(([name, path], i) => (
          <li key={path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i < items.length - 1 ? (
              <Link href={path} className="flex items-center min-h-8 text-ink-2 no-underline hover:underline">
                {name}
              </Link>
            ) : (
              <span aria-current="page">{name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
