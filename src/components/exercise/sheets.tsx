"use client";

import { Buddy } from "@/components/cast/Buddy";
import { Area, Btn, errorMessage, IconBtn, Loading, Mixed, Modal, ToggleRow } from "@/components/kit";
import { TipBlocks } from "@/components/learn/Tips";
import { readMute, saveMute } from "@/lib/exercise/mute";
import { appApi, errorCode, learnApi, sessionApi } from "@/services/v2";
import { QuotaBody, useQuotaTitle } from "@/components/billing/QuotaSheet";
import { useToastStore } from "@/stores/useToastStore";
import type { Answer, Explanation, ReportReason } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";

/** "Vì sao sai?": giải thích ngắn bằng tiếng Việt cho đúng câu vừa làm. */
export function WhySheet({
  open,
  onClose,
  onNext,
  exerciseId,
  sessionId,
  answer,
  unitId,
}: {
  open: boolean;
  onClose: () => void;
  onNext: () => void;
  exerciseId: string;
  sessionId: string;
  answer: Answer | null;
  unitId?: string;
}) {
  const toast = useToastStore((s) => s.addToast);
  const [question, setQuestion] = useState<string | undefined>();
  const [voted, setVoted] = useState<boolean | null>(null);
  const q = useQuery({
    queryKey: ["explain", sessionId, exerciseId, question ?? ""],
    queryFn: () => sessionApi.explain(exerciseId, { sessionId, answer: answer ?? { skipped: true }, question }),
    enabled: open,
    retry: false,
    staleTime: Infinity,
  });
  const d: Explanation | undefined = q.data;
  const quota = errorCode(q.error) === "QUOTA_EXCEEDED";
  const quotaTitle = useQuotaTitle("aiExplain", quota);
  const vote = (ok: boolean) => {
    setVoted(ok);
    appApi.track([{ name: "ai_explain_feedback", props: { exerciseId, helpful: ok } }]).catch(() => {});
    toast("Cảm ơn bạn đã góp ý.", "success");
  };
  return (
    <Modal open={open} onClose={onClose} title={quota ? quotaTitle : (question ?? "Vì sao chưa đúng?")} sheet width={560}>
      {q.isPending && <Loading label="Đang viết lời giải thích" className="py-8" small />}
      {q.isError &&
        (quota ? (
          <QuotaBody metric="aiExplain" onClose={onClose}>
            {unitId && <TipsInline unitId={unitId} />}
          </QuotaBody>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-base leading-[1.6] text-ink-2">AI chưa trả lời được lúc này. Bạn xem Mẹo của đơn vị nhé.</p>
            {unitId ? <TipsInline unitId={unitId} /> : <p className="text-sm text-ink-3">{errorMessage(q.error)}</p>}
          </div>
        ))}
      {!quota && (
        <Mai mood={q.isPending ? "nghi" : "noi"}>{q.isPending ? "Để cô xem lại câu này nhé." : d ? "Cô giải thích cho bạn." : "Cô chưa trả lời được, bạn xem mẹo trước nhé."}</Mai>
      )}
      {d && (
        <>
          {d.explanation.split(/\n{2,}/).map((t, i) => (
            <p key={i} className="text-base leading-[1.6] text-ink-2 whitespace-pre-line">
              <Mixed>{t}</Mixed>
            </p>
          ))}
          {!!d.examples?.length && (
            <div className="flex flex-col gap-2 p-4 rounded-[16px] bg-ground text-base leading-[1.5]">
              {d.examples.map((e, i) => (
                <span key={i}>
                  <b>
                    <Mixed>{e.text}</Mixed>
                  </b>
                  <span className="block text-sm text-ink-2">{e.translation}</span>
                </span>
              ))}
            </div>
          )}
          {d.followUps.length > 0 && (
            <div className="flex items-center flex-wrap gap-2">
              {d.followUps.map((x) => (
                <button key={x} type="button" onClick={() => setQuestion(x)} className="min-h-11 px-3.5 py-2 rounded-[12px] bg-surface border border-line text-sm font-semibold text-ink hover:bg-ground text-left">
                  {x}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-ink-3 leading-[1.45]">
              {d.remaining != null && `Còn ${d.remaining} lần hỏi hôm nay. `}
              {d.source === "ai" ? "AI có thể sai." : "Do biên tập viên viết."}
            </span>
            <span className="flex items-center flex-none">
              <IconBtn icon={ThumbsUp} label="Hữu ích" aria-pressed={voted === true} disabled={voted != null} onClick={() => vote(true)} />
              <IconBtn icon={ThumbsDown} label="Chưa đúng" aria-pressed={voted === false} disabled={voted != null} onClick={() => vote(false)} />
            </span>
          </div>
        </>
      )}
      <Btn block size={56} onClick={onNext}>
        Đã hiểu, tiếp tục
      </Btn>
    </Modal>
  );
}

/** Cô Mai đứng đầu tấm mẹo và lời giải thích. */
function Mai({ mood = "noi", children }: { mood?: "noi" | "nghi"; children: string }) {
  return (
    <div className="flex items-end gap-3 -mb-1">
      <Buddy who="mai" bust mood={mood} size={92} />
      <p className="mb-2.5 px-4 py-2.5 rounded-[16px] rounded-bl-[4px] bg-brand-soft text-[15px] font-medium leading-[1.5]">{children}</p>
    </div>
  );
}

function TipsInline({ unitId }: { unitId: string }) {
  const q = useQuery({ queryKey: ["tips", unitId], queryFn: () => learnApi.tips(unitId), staleTime: Infinity });
  if (q.isPending) return <Loading className="py-6" small />;
  if (!q.data?.blocks.length) return <p className="text-[15px] text-ink-3">Đơn vị này chưa có mẹo.</p>;
  return <TipBlocks blocks={q.data.blocks} compact />;
}

export function TipsSheet({ open, onClose, unitId, hint }: { open: boolean; onClose: () => void; unitId?: string; hint?: string }) {
  return (
    <Modal open={open} onClose={onClose} title="Mẹo của bài" sheet width={600}>
      <Mai>Đọc nhanh rồi quay lại câu hỏi nhé.</Mai>
      {hint && (
        <p className="p-4 rounded-[14px] bg-gold-soft text-base leading-[1.55]">
          <Mixed>{hint}</Mixed>
        </p>
      )}
      {open && unitId ? <TipsInline unitId={unitId} /> : !hint && <p className="text-[15px] text-ink-2">Câu này chưa có mẹo riêng.</p>}
      <Btn block size={56} onClick={onClose}>
        Quay lại câu hỏi
      </Btn>
    </Modal>
  );
}

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SHOULD_BE_CORRECT", label: "Câu trả lời của tôi phải được tính đúng" },
  { value: "UNNATURAL", label: "Bản dịch tiếng Việt chưa tự nhiên" },
  { value: "AUDIO", label: "Âm thanh sai hoặc không nghe được" },
  { value: "OTHER", label: "Lỗi khác" },
];

export function ReportSheet({
  open,
  onClose,
  exerciseId,
  sessionId,
  answer,
}: {
  open: boolean;
  onClose: () => void;
  exerciseId: string;
  sessionId?: string;
  answer: Answer | null;
}) {
  const toast = useToastStore((s) => s.addToast);
  const [reason, setReason] = useState<ReportReason>("SHOULD_BE_CORRECT");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await sessionApi.report(exerciseId, { reason, note: note.trim() || undefined, answer: answer ?? undefined, sessionId });
      toast("Cảm ơn bạn. Đội nội dung sẽ xem câu này.", "success");
      setNote("");
      onClose();
    } catch (e) {
      toast(errorMessage(e, "Chưa gửi được, bạn thử lại nhé."), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Câu này có vấn đề gì?" sheet>
      <div role="radiogroup" aria-label="Loại lỗi" className="flex flex-col">
        {REASONS.map((r) => (
          <label key={r.value} className="flex items-center gap-3 min-h-13 text-base border-b border-line-2 cursor-pointer">
            <input type="radio" name="report" checked={reason === r.value} onChange={() => setReason(r.value)} className="size-5 flex-none flex-none accent-[var(--brand)]" />
            {r.label}
          </label>
        ))}
      </div>
      <Area label="Ghi chú (không bắt buộc)" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="min-h-20" />
      <Btn block size={56} loading={busy} onClick={send}>
        Gửi báo lỗi
      </Btn>
    </Modal>
  );
}

export function QuitSheet({ open, onClose, onQuit, done, total }: { open: boolean; onClose: () => void; onQuit: () => void; done: number; total: number }) {
  return (
    <Modal open={open} onClose={onClose} title="Thoát bài lúc này?" sheet width={460}>
      <p className="text-base leading-[1.6] text-ink-2">
        Bạn đã làm {done} trên {total} câu. Bài được lưu 24 giờ, quay lại sẽ học tiếp từ đây.
      </p>
      <Btn block size={56} onClick={onClose}>
        Học tiếp
      </Btn>
      <Btn block kind="sec" onClick={onQuit}>
        Thoát
      </Btn>
    </Modal>
  );
}

export function MuteSheet({ open, onClose, onApply }: { open: boolean; onClose: () => void; onApply: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Không tiện nghe hoặc nói?" sheet>
      {open && <MuteForm onApply={onApply} />}
    </Modal>
  );
}
function MuteForm({ onApply }: { onApply: () => void }) {
  const [v, setV] = useState(() => {
    const m = readMute();
    return { listening: !!m.listening, speaking: !!m.speaking };
  });
  const [until] = useState(() => new Date(Date.now() + 3600_000).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }));
  return (
    <>
      <p className="text-base leading-[1.6] text-ink-2">Chọn dạng bài muốn ẩn trong 1 giờ. Những bài sau sẽ thay bằng câu đọc và viết.</p>
      <div className="flex flex-col">
        <ToggleRow title="Ẩn câu nghe" desc={v.listening ? `Bật lại lúc ${until}` : undefined} checked={v.listening} onChange={(listening) => setV({ ...v, listening })} />
        <ToggleRow title="Ẩn câu nói" desc={v.speaking ? `Bật lại lúc ${until}` : undefined} checked={v.speaking} onChange={(speaking) => setV({ ...v, speaking })} />
      </div>
      <Btn
        block
        size={56}
        onClick={() => {
          saveMute(v);
          onApply();
        }}
      >
        Áp dụng và học tiếp
      </Btn>
    </>
  );
}
