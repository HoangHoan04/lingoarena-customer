"use client";

import { Bar, Btn, Card, Chip, Empty, ErrorState, Field, H2, Hanzi, IconBtn, ListRow, Mixed, Modal, Pills, SkeletonList, Table, Tabs, type Tone } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { reviewApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ItemKind, KnowledgeRow, KnowledgeState } from "@/types/v2";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Boxes, CircleCheck, CircleX, Search, Volume2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { KIND } from "./ReviewHome";

const TAKE = 20;

export function dueText(due?: string): { t: string; tone: Tone } {
  if (!due) return { t: "Chưa xếp lịch", tone: "mute" };
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  const days = Math.floor((new Date(due).getTime() - a.getTime()) / 864e5);
  if (days <= 0) return { t: "Hôm nay", tone: "bad" };
  if (days === 1) return { t: "Mai", tone: "gold" };
  if (days < 60) return { t: `${days} ngày`, tone: "ok" };
  return { t: `${Math.round(days / 30)} tháng`, tone: "ok" };
}

function Detail({ row, onClose }: { row: KnowledgeRow | null; onClose: () => void }) {
  const id = row?.item.id;
  const q = useQuery({ queryKey: ["review", "item", id], queryFn: () => reviewApi.item(id!), enabled: !!id });
  const it = q.data?.item ?? row?.item;
  return (
    <Modal open={!!row} onClose={onClose} title={it?.text ?? ""} hideTitle sheet>
      {it && (
        <>
          <div className="flex items-center justify-between gap-3 pr-10">
            <div className="flex flex-col gap-1">
              {hasHan(it.text) ? <Hanzi text={it.text} pinyin={it.reading} size={40} /> : <h2 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-bold">{it.text}</h2>}
              {!hasHan(it.text) && it.reading && <span className="text-[15px] text-ink-3">{it.reading}</span>}
              <span className="text-[17px] font-semibold">{it.meaningVi}</span>
            </div>
            <IconBtn icon={Volume2} label={`Nghe ${it.text}`} className="bg-brand-soft text-brand" onClick={() => speak(it.text, hasHan(it.text) ? "zh-Hans" : "en", { url: it.audioUrl })} />
          </div>
          {it.examples?.map((e, i) => (
            <p key={i} className="text-base leading-[1.6] p-3.5 rounded-[14px] bg-ground">
              <Mixed>{e.text}</Mixed>
              <br />
              <span className="text-ink-2">{e.translation}</span>
            </p>
          ))}
          {!!q.data?.lessons.length && (
            <div className="flex flex-col">
              <H2 className="text-lg pb-1">Học ở bài</H2>
              {q.data.lessons.map((l) => (
                <ListRow key={l.lessonId} title={<Mixed>{l.title}</Mixed>} href={`/learn/lesson/${l.lessonId}`} />
              ))}
            </div>
          )}
          {!!q.data?.history.length && (
            <div className="flex flex-col gap-1">
              <H2 className="text-lg pb-1">Lần ôn gần đây</H2>
              {q.data.history.slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-center justify-between gap-2.5 py-1.5 text-[15px]">
                  <span className="flex items-center gap-2">
                    {h.correct ? <CircleCheck size={18} className="text-ok" aria-hidden /> : <CircleX size={18} className="text-bad" aria-hidden />}
                    {h.correct ? "Nhớ" : "Quên"}
                  </span>
                  <span className="text-ink-3">{new Date(h.at).toLocaleDateString("vi-VN")}</span>
                </div>
              ))}
            </div>
          )}
          <Btn block href={`/review/practice?items=${it.id}`}>
            Luyện mục này
          </Btn>
        </>
      )}
    </Modal>
  );
}

export function ItemsView() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const init = useSearchParams().get("state") as KnowledgeState | null;
  const [kind, setKind] = useState<"all" | ItemKind>("all");
  const [state, setState] = useState<"all" | KnowledgeState>(init ?? "all");
  const [kw, setKw] = useState("");
  const keyword = useDebounced(kw.trim());
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<KnowledgeRow | null>(null);
  const q = useQuery({
    queryKey: ["review", "items", kind, state, keyword, page],
    queryFn: () =>
      reviewApi.items(page * TAKE, TAKE, {
        kind: kind === "all" ? undefined : kind,
        state: state === "all" ? undefined : state,
        keyword: keyword || undefined,
      }),
    enabled: authed,
    placeholderData: keepPreviousData,
  });
  const c = q.data?.counts;
  const total = q.data?.total ?? 0;
  const reset = <T,>(f: (v: T) => void) => (v: T) => {
    f(v);
    setPage(0);
  };
  const kinds = (Object.keys(KIND) as ItemKind[]).filter((k) => !c || c[k] > 0 || k === kind);
  return (
    <>
      <PageHead back="/review" title="Kho kiến thức" desc="Mọi thứ bạn đã học, kèm ngày ôn tiếp theo." />
      <Tabs<"all" | ItemKind>
        label="Loại mục"
        value={kind}
        onChange={reset(setKind)}
        items={[{ value: "all", label: `Tất cả ${c?.all ?? ""}` }, ...kinds.map((k) => ({ value: k, label: `${KIND[k].label} ${c?.[k] ?? ""}` }))]}
      />
      <div className="flex flex-col sm:flex sm:flex-row sm:items-center gap-3">
        <Field label="Tìm" hideLabel icon={Search} placeholder="Tìm từ hoặc nghĩa" value={kw} onChange={(e) => reset(setKw)(e.target.value)} wrapClassName="sm:flex-1" />
        <Pills<"all" | KnowledgeState>
          value={state}
          onChange={reset(setState)}
          items={[
            { value: "all", label: "Tất cả" },
            { value: "due", label: "Đến hạn" },
            { value: "weak", label: "Yếu" },
            { value: "strong", label: "Nhớ chắc" },
          ]}
        />
      </div>
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.data.length ? (
        <Empty icon={Boxes} tone="violet" title={keyword || state !== "all" || kind !== "all" ? "Không có mục nào khớp" : "Kho còn trống"} action={!keyword && state === "all" ? <Btn href="/learn">Học bài đầu tiên</Btn> : <Btn kind="sec" onClick={() => { setKw(""); setKind("all"); setState("all"); }}>Bỏ bộ lọc</Btn>} />
      ) : (
        <>
          <Card className="p-2 sm:p-2">
            <Table
              minWidth={600}
              columns={[{ label: "Mục", width: 26 }, { label: "Nghĩa", width: 28 }, { label: "Độ nhớ", width: 22 }, { label: "Ôn lại", width: 14 }, { label: <span className="sr-only">Nghe</span>, width: 10, align: "right" }]}
              rows={q.data.data.map((r) => {
                const d = dueText(r.due);
                return [
                  <button key="t" type="button" onClick={() => setOpen(r)} className="p-0 min-h-10 bg-transparent text-ink font-semibold text-left hover:underline">
                    <Mixed>{r.item.text}</Mixed>
                    {r.item.reading && <span className="block font-normal text-[13px] text-ink-3">{r.item.reading}</span>}
                  </button>,
                  r.item.meaningVi,
                  <Bar key="b" value={r.memory} tone={r.memory < 40 ? "bad" : r.memory < 65 ? "gold" : "ok"} label={`Độ nhớ ${r.item.text}`} />,
                  <Chip key="d" tone={d.tone}>
                    {d.t}
                  </Chip>,
                  <IconBtn key="s" icon={Volume2} label={`Nghe ${r.item.text}`} onClick={() => speak(r.item.text, hasHan(r.item.text) ? "zh-Hans" : "en", { url: r.item.audioUrl })} />,
                ];
              })}
            />
          </Card>
          <Pager page={page} take={TAKE} total={total} onPage={setPage} />
        </>
      )}
      <Detail row={open} onClose={() => setOpen(null)} />
    </>
  );
}

export function Pager({ page, take, total, onPage, noun = "mục" }: { page: number; take: number; total: number; onPage: (p: number) => void; noun?: string }) {
  if (total <= take) return null;
  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <span className="text-sm text-ink-2">
        Hiện {page * take + 1} đến {Math.min(total, (page + 1) * take)} trong {total} {noun}
      </span>
      <div className="flex items-center gap-2">
        <Btn kind="sec" size={44} disabled={page === 0} onClick={() => onPage(page - 1)}>
          Trước
        </Btn>
        <Btn kind="sec" size={44} disabled={(page + 1) * take >= total} onClick={() => onPage(page + 1)}>
          Sau
        </Btn>
      </div>
    </div>
  );
}
