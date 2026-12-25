"use client";

import { Card } from "@/components/kit";
import { usePathname, useRouter } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import { PageHead } from "./PageHead";
import { SearchBox } from "./SearchDialog";

export function SearchPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  return (
    <div className="flex flex-col gap-5 w-full mx-auto max-w-190">
      <PageHead title="Tìm kiếm" />
      <Card className="flex flex-col gap-4">
        <SearchBox initial={sp.get("q") ?? ""} onChange={(q) => router.replace(q ? `${path}?q=${encodeURIComponent(q)}` : path, { scroll: false })} />
      </Card>
    </div>
  );
}
