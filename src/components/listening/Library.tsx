"use client";

import { Btn, Card, Chip, Empty, ErrorState, Field, Pills, Skeleton, TONE, Tabs, type Tone } from "@/components/kit";
import { Pager } from "@/components/review/Items";
import { PageHead } from "@/components/shell";
import { clock } from "@/hooks/useCountdown";
import { useDebounced } from "@/hooks/useDebounced";
import { Link, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { extractYoutubeId } from "@/lib/youtube";
import { questionService } from "@/services/question.service";
import type { QuestionGroup } from "@/types/question";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, Building2, Coffee, Headphones, Link2, Moon, Plane, Search, Soup, type LucideIcon } from "lucide-react";
import { useState } from "react";

const TAKE = 24;
const LOOK: [LucideIcon, Tone][] = [
  [Moon, "violet"],
  [Coffee, "amber"],
  [Building2, "brand"],
  [Plane, "ok"],
  [Soup, "bad"],
  [BriefcaseBusiness, "plum"],
];
export const lookOf = (id: string) => LOOK[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % LOOK.length];
const LEVEL: Record<string, string> = { A1: "Dễ", A2: "Dễ", B1: "Vừa", B2: "Vừa", C1: "Khó", C2: "Khó" };
export const levelVi = (l?: string | null) => (l ? (LEVEL[l.toUpperCase()] ?? l) : "");

export function MediaCard({ g }: { g: QuestionGroup }) {
  const [Icon, tone] = lookOf(g.id);
  const n = g.questionsCount ?? g.questions?.length ?? 0;
  return (
    <Link href={`/listening/${g.id}`} className="flex flex-col gap-3 p-3.5 pb-4.5 rounded-[20px] bg-surface border border-line-2 no-underline text-ink hover:border-line">
      <span className={cn("relative flex items-center justify-center h-35 rounded-[16px] overflow-hidden", TONE[tone])}>
        <Icon size={56} strokeWidth={1.4} aria-hidden />
        {(g.thumbnailUrl || g.youtubeId) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={g.thumbnailUrl || `https://i.ytimg.com/vi/${g.youtubeId}/mqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        {!!g.durationSec && <span className="absolute right-2.5 bottom-2.5 px-2 h-6.5 flex items-center rounded-[6px] bg-night text-on-night text-[13px] font-semibold tabular-nums">{clock(g.durationSec)}</span>}
      </span>
      <span className="text-base font-bold leading-[1.4]">{g.title}</span>
      <span className="flex items-center flex-wrap gap-2 mt-auto">
        {g.cefrLevel && <Chip tone="mute">{levelVi(g.cefrLevel)}</Chip>}
        {g.examType?.name && <Chip tone="brand">{g.examType.name}</Chip>}
        {!g.youtubeId && n > 0 && <Chip tone="mute">{n} câu hỏi</Chip>}
      </span>
    </Link>
  );
}

type Tab = "video" | "audio";
export function ListeningLibrary() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("video");
  const [kw, setKw] = useState("");
  const [lv, setLv] = useState("ALL");
  const [page, setPage] = useState(0);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const keyword = useDebounced(kw.trim());
  const q = useQuery({
    queryKey: ["listen", tab, keyword, page],
    queryFn: () =>
      questionService.paginationGroups(page * TAKE, TAKE, {
        hasAudio: true,
        stimulusType: tab === "video" ? "video_youtube" : "audio_conversation",
        keyword: keyword || undefined,
      }),
    placeholderData: keepPreviousData,
  });
  const rows = (q.data?.data ?? []).filter((g) => lv === "ALL" || levelVi(g.cefrLevel) === lv);

  const open = async () => {
    const id = extractYoutubeId(url);
    if (!id) return setErr("Link chưa đúng. Dán địa chỉ video YouTube, ví dụ https://www.youtube.com/watch?v=...");
    setBusy(true);
    setErr("");
    try {
      const r = await questionService.paginationGroups(0, 200, { hasAudio: true, stimulusType: "video_youtube" });
      const hit = r.data.find((g) => g.youtubeId === id);
      if (hit) router.push(`/listening/${hit.id}`);
      else setErr("Video này chưa có phụ đề chép chính tả trong kho. Chọn một video có sẵn bên dưới nhé.");
    } catch {
      setErr("Chưa kiểm tra được video. Thử lại nhé.");
    }
    setBusy(false);
  };

  return (
    <>
      <PageHead back="/practice" title="Nghe" desc="Video chép chính tả và bài nghe theo dạng đề thi." />
      <Card className="flex flex-col gap-2.5">
        <form
          className="flex flex-col sm:flex sm:flex-row sm:items-center gap-3 sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void open();
          }}
        >
          <Field label="Dán link YouTube để mở bài chép chính tả" icon={Link2} placeholder="https://www.youtube.com/watch?v=..." value={url} onChange={(e) => { setUrl(e.target.value); setErr(""); }} wrapClassName="sm:flex-1" inputMode="url" />
          <Btn type="submit" loading={busy} disabled={!url.trim()}>
            Mở video
          </Btn>
        </form>
        <p role={err ? "alert" : undefined} className={cn("text-[13px]", err ? "text-bad" : "text-ink-3")}>
          {err || "Chỉ dùng được với video đã có phụ đề trong kho LingoArena."}
        </p>
      </Card>
      <Tabs<Tab>
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(0);
        }}
        items={[
          { value: "video", label: "Video" },
          { value: "audio", label: "Bài nghe theo đề thi" },
        ]}
      />
      <div className="flex flex-col sm:flex sm:flex-row sm:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm bài nghe" value={kw} onChange={(e) => { setKw(e.target.value); setPage(0); }} wrapClassName="sm:flex-1" />
        <Pills label="Độ khó" value={lv} onChange={setLv} items={["ALL", "Dễ", "Vừa", "Khó"].map((v) => ({ value: v, label: v === "ALL" ? "Tất cả" : v }))} />
      </div>
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-60 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !rows.length ? (
        <Empty
          icon={Headphones}
          tone="ok"
          title={keyword || lv !== "ALL" ? "Không có bài nghe nào khớp" : tab === "video" ? "Chưa có video nào" : "Chưa có bài nghe nào"}
          action={
            (keyword || lv !== "ALL") && (
              <Btn kind="sec" onClick={() => { setKw(""); setLv("ALL"); }}>
                Xóa bộ lọc
              </Btn>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4.5">
            {rows.map((g) => (
              <MediaCard key={g.id} g={g} />
            ))}
          </div>
          <Pager page={page} take={TAKE} total={q.data.total} onPage={setPage} noun="bài" />
        </>
      )}
    </>
  );
}
