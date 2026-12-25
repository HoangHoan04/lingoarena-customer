"use client";

import { Bar, Btn, Card, Chip, ErrorState, GuestGate, H1, H2, Modal, ModalActions, P, RouteLine, SkeletonList, Area, errorMessage } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { writingApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { WritingSubmission } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";

type H = NonNullable<WritingSubmission["result"]>["highlights"][number];

/** Cắt bài viết thành đoạn thường và đoạn tô nền, bỏ các đoạn chồng nhau. */
function mark(text: string, hs: H[]) {
  const at = hs
    .map((h) => ({ h, i: text.indexOf(h.text) }))
    .filter((x) => x.i >= 0 && x.h.text)
    .sort((a, b) => a.i - b.i);
  const out: { t: string; h?: H }[] = [];
  let p = 0;
  for (const { h, i } of at) {
    if (i < p) continue;
    if (i > p) out.push({ t: text.slice(p, i) });
    out.push({ t: h.text, h });
    p = i + h.text.length;
  }
  if (p < text.length) out.push({ t: text.slice(p) });
  return out;
}

function Wait() {
  const [n, setN] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setN((v) => Math.min(3, v + 1)), 9000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center justify-center py-12">
      <section className="flex flex-col items-center text-center gap-5.5 max-w-140 w-full p-6 sm:p-10 rounded-[28px] bg-surface border border-line-2" role="status">
        <H1>Đang chấm bài của bạn</H1>
        <P className="text-[17px]">Thường mất dưới 1 phút. Bạn có thể rời trang, xong sẽ có thông báo.</P>
        <div className="w-full py-2">
          <RouteLine total={4} current={n} />
          <div className="flex items-center justify-between pt-2.5 text-sm text-ink-2">
            {["Đọc bài", "Ngữ pháp", "Tiêu chí", "Gợi ý"].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
        </div>
        <Btn kind="sec" href="/practice">
          Về Luyện tập
        </Btn>
      </section>
    </div>
  );
}

function Report({ sub: s, from }: { sub: WritingSubmission; from: string | null }) {
  const toast = useToastStore((x) => x.addToast);
  const r = s.result!;
  const [open, setOpen] = useState<H | null>(null);
  const [ask, setAsk] = useState(false);
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(s.disputed);
  const parts = useMemo(() => mark(s.content, r.highlights ?? []), [s, r]);
  const num = (v: number) => v.toLocaleString("vi-VN", { minimumFractionDigits: r.scaleMax <= 10 ? 1 : 0 });
  return (
    <>
      <PageHead
        back="/writing"
        title={`Ước lượng ${r.scaleMax === 9 ? "band " : ""}${num(r.overall)}${r.scaleMax === 9 ? "" : ` trên ${r.scaleMax}`}`}
        desc={`${s.promptTitle}, ${s.wordCount} từ. Điểm do AI ước lượng, không phải điểm thi chính thức.`}
        actions={
          <>
            <Btn kind="txt" disabled={sent} onClick={() => setAsk(true)}>
              {sent ? "Đã báo chấm sai" : "AI chấm sai?"}
            </Btn>
            <Btn href={from ? `/writing/${from}` : "/writing"}>{from ? "Viết lại" : "Đề khác"}</Btn>
          </>
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
        {r.criteria.map((c) => (
          <div key={c.code} className="flex flex-col gap-2.5 p-5 rounded-[18px] bg-surface border border-line-2">
            <span className="text-[15px] text-ink-2">{c.name}</span>
            <span className="font-heading tracking-[-0.01em] text-balance text-[32px] font-extrabold tabular-nums">{num(c.score)}</span>
            <Bar value={(c.score / r.scaleMax) * 100} label={c.name} />
            {c.comment && <span className="text-sm leading-[1.5] text-ink-2">{c.comment}</span>}
          </div>
        ))}
      </div>
      <TwoCol
        side={
          r.priorities.length > 0 && (
            <Card className="flex flex-col">
              <H2>{r.priorities.length} điều nên sửa trước</H2>
              {r.priorities.map((p, i) => (
                <div key={i} className="flex flex-col gap-1 py-3 border-b border-line-2 last:border-0">
                  <span className="text-base font-semibold">{p.title}</span>
                  <P>{p.note}</P>
                </div>
              ))}
            </Card>
          )
        }
      >
        <Card className="flex flex-col gap-4 sm:p-7">
          <H2>Bài của bạn</H2>
          <p lang="en" className="text-[17px] leading-[1.9] whitespace-pre-line">
            {parts.map((p, i) =>
              p.h ? (
                <button key={i} type="button" onClick={() => setOpen(p.h!)} className={p.h.type === "GOOD" ? "inline text-left bg-ok-soft text-ink rounded-[6px] px-0.5" : "inline text-left bg-gold-soft text-ink rounded-[6px] px-0.5 underline decoration-dotted underline-offset-4"}>
                  {p.t}
                </button>
              ) : (
                <Fragment key={i}>{p.t}</Fragment>
              ),
            )}
          </p>
          <div className="flex items-center flex-wrap gap-2.5">
            <Chip tone="gold">Cần sửa</Chip>
            <Chip tone="ok">Viết tốt</Chip>
            <span className="text-sm text-ink-2">Chạm phần tô nền để xem cách sửa.</span>
          </div>
        </Card>
        {r.summary && (
          <Card className="flex flex-col gap-2">
            <H2>Nhận xét chung</H2>
            <P className="text-base leading-[1.65]">{r.summary}</P>
          </Card>
        )}
        <Card className="flex flex-col gap-2">
          <H2>Đề bài</H2>
          <p lang="en" className="text-base leading-[1.6] text-ink-2 whitespace-pre-line">{s.promptText}</p>
        </Card>
      </TwoCol>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.type === "GOOD" ? "Viết tốt" : "Nên sửa"} sheet>
        <p className="text-[17px] leading-[1.6]">
          <span className={open?.type === "GOOD" ? "bg-ok-soft" : "bg-gold-soft"}>{open?.text}</span>
        </p>
        {open?.suggestion && (
          <p className="text-[17px] leading-[1.6]">
            <span className="text-sm text-ink-2 block">Viết lại</span>
            <b>{open.suggestion}</b>
          </p>
        )}
        <P>{open?.note}</P>
      </Modal>
      <Modal open={ask} onClose={() => setAsk(false)} title="Báo AI chấm sai">
        <Area label="Bạn thấy chỗ nào chưa đúng?" rows={4} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Ví dụ: câu này đúng ngữ pháp nhưng bị báo sai" />
        <ModalActions>
          <Btn kind="sec" onClick={() => setAsk(false)}>
            Đóng
          </Btn>
          <Btn
            loading={busy}
            disabled={why.trim().length < 5}
            onClick={async () => {
              setBusy(true);
              try {
                await writingApi.dispute(s.id, why.trim());
                setSent(true);
                setAsk(false);
                toast("Đã gửi. Người phụ trách nội dung sẽ xem lại bài này.", "success");
              } catch (e) {
                toast(errorMessage(e), "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            Gửi
          </Btn>
        </ModalActions>
      </Modal>
    </>
  );
}

export function WritingResult({ id }: { id: string }) {
  const from = useSearchParams().get("from");
  const q = useQuery({
    queryKey: ["writing-submission", id],
    queryFn: () => writingApi.get(id),
    refetchInterval: (x) => (["PENDING", "GRADING"].includes(x.state.data?.status ?? "") ? 4000 : false),
  });
  return (
    <GuestGate title="Đăng nhập để xem bài đã chấm">
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài" />
      ) : q.data.status === "GRADED" && q.data.result ? (
        <Report sub={q.data} from={from} />
      ) : q.data.status === "FAILED" ? (
        <>
          <PageHead back="/writing" title="Chưa chấm được bài này" desc="Bài của bạn vẫn được giữ và lần chấm này không tính lượt. Hệ thống sẽ thử lại, xong sẽ có thông báo." actions={<Btn onClick={() => q.refetch()}>Kiểm tra lại</Btn>} />
          <Card>
            <p lang="en" className="text-[17px] leading-[1.8] whitespace-pre-line">{q.data.content}</p>
          </Card>
          <Link href="/support/new" className="text-[15px] font-semibold text-brand">
            Báo lỗi cho hỗ trợ
          </Link>
        </>
      ) : (
        <Wait />
      )}
    </GuestGate>
  );
}
