"use client";

import { Area, Btn, Card, Chip, Empty, ErrorState, Field, IconBtn, Mixed, Modal, ModalActions, Notice, SkeletonList, errorMessage } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { useSaveWord } from "@/hooks/useSaveWord";
import { Link } from "@/i18n/routing";
import { hasHan } from "@/lib/lang";
import { loadNotebook } from "@/lib/notebook";
import { speak } from "@/lib/speech";
import { formatIpa } from "@/lib/vocab";
import { dictApi, reviewApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { NotebookWord } from "@/types/vocabulary";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, NotebookPen, Plus, Search, Trash2, Volume2 } from "lucide-react";
import { useState } from "react";
import { Pager, dueText } from "./Items";

const TAKE = 24;

export function AddWord({ open, onClose, initial = "" }: { open: boolean; onClose: () => void; initial?: string }) {
  return (
    <Modal open={open} onClose={onClose} title="Thêm từ">
      {open && <AddForm initial={initial} onClose={onClose} />}
    </Modal>
  );
}

function AddForm({ initial, onClose }: { initial: string; onClose: () => void }) {
  const [word, setWord] = useState(initial);
  const [meaning, setMeaning] = useState<string | null>(null);
  const [example, setExample] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { save } = useSaveWord();
  const text = useDebounced(word.trim(), 450);
  const hit = useQuery({
    queryKey: ["dict-lookup", text],
    queryFn: () => dictApi.lookup(text).catch(() => null),
    enabled: text.length > 1 || hasHan(text),
    staleTime: Infinity,
  });
  const found = text === word.trim() ? hit.data : null;
  const m = meaning ?? found?.meaningVi ?? "";
  const e = example ?? found?.examples?.[0]?.text ?? "";
  const ready = !!word.trim() && !!m.trim();

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    // Người học sửa nghĩa thì lưu bản của họ, không ghi đè bằng từ điển
    const own = meaning != null && meaning.trim() !== found?.meaningVi;
    const hint = found?.examples?.[0];
    const ownExample = !!e.trim() && e.trim() !== hint?.text;
    const custom = own || ownExample || !!note.trim();
    const ok = await save({
      id: found && !custom ? found.id : undefined,
      text: word.trim(),
      meaningVi: m.trim(),
      note: note.trim() || undefined,
      example: e.trim() || undefined,
      exampleTranslation: ownExample ? undefined : hint?.translation || undefined,
    });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        void submit();
      }}
    >
      <Field label="Từ hoặc cụm từ" required autoFocus autoCapitalize="off" value={word} onChange={(ev) => setWord(ev.target.value)} />
      {found && (
        <Notice tone="ok" icon={CircleCheck}>
          Có trong từ điển. Đã điền sẵn nghĩa{found.reading ? ` và phiên âm ${found.reading}` : ""}.
        </Notice>
      )}
      <Field label="Nghĩa tiếng Việt" required value={m} onChange={(ev) => setMeaning(ev.target.value)} />
      <Field label="Câu ví dụ" maxLength={500} value={e} onChange={(ev) => setExample(ev.target.value)} />
      <Area label="Ghi chú của bạn" rows={3} placeholder="Mẹo nhớ, nơi gặp từ này" value={note} onChange={(ev) => setNote(ev.target.value)} />
      <ModalActions>
        <Btn kind="sec" onClick={onClose}>
          Hủy
        </Btn>
        <Btn type="submit" disabled={!ready} loading={busy}>
          Lưu từ
        </Btn>
      </ModalActions>
    </form>
  );
}

export function NotebookView() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const [kw, setKw] = useState("");
  const keyword = useDebounced(kw.trim());
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState<NotebookWord | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ["notebook", keyword],
    queryFn: () => loadNotebook(keyword || undefined),
    enabled: authed,
    placeholderData: keepPreviousData,
  });

  // Xóa từ cuối của trang sau thì lùi về trang còn từ
  const at = Math.min(page, Math.max(0, Math.ceil((q.data?.length ?? 0) / TAKE) - 1));

  const remove = async () => {
    if (!del) return;
    setBusy(true);
    try {
      await reviewApi.removeNotebook(del.id);
      void qc.invalidateQueries({ queryKey: ["notebook"] });
      void qc.invalidateQueries({ queryKey: ["review"] });
      toast(`Đã xóa “${del.headword}” khỏi sổ tay.`, "success");
      setDel(null);
    } catch (e) {
      toast(errorMessage(e, "Chưa xóa được từ này."), "error");
    }
    setBusy(false);
  };

  return (
    <>
      <PageHead
        back="/review"
        title="Sổ tay từ vựng"
        desc="Từ bạn tự lưu khi đọc, nghe hoặc tra từ điển."
        actions={
          <Btn icon={Plus} onClick={() => setAdding(true)}>
            Thêm từ
          </Btn>
        }
      />
      <Field
        label="Tìm trong sổ tay"
        hideLabel
        icon={Search}
        placeholder="Tìm từ hoặc nghĩa"
        value={kw}
        onChange={(e) => {
          setKw(e.target.value);
          setPage(0);
        }}
        wrapClassName="max-w-md"
      />
      {q.isPending ? (
        <SkeletonList rows={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.length ? (
        <Empty
          icon={NotebookPen}
          title={keyword ? "Không có từ nào khớp" : "Sổ tay còn trống"}
          action={!keyword && <Btn onClick={() => setAdding(true)}>Thêm từ đầu tiên</Btn>}
        >
          {keyword ? "Thử từ khác hoặc xóa ô tìm." : "Chạm vào từ bất kỳ khi đọc hoặc nghe rồi bấm Lưu từ, từ đó sẽ nằm ở đây."}
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4">
            {q.data.slice(at * TAKE, (at + 1) * TAKE).map((w) => {
              const ex = w.example || w.exampleEn || w.examples?.[0]?.sentence;
              const note = w.noteText;
              const d = dueText(w.nextReviewAt ?? undefined);
              return (
                <Card key={w.id} className="flex flex-col gap-2 p-5 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold break-words min-w-0">
                      {w.custom ? (
                        <Mixed>{w.headword}</Mixed>
                      ) : (
                        <Link href={`/vocabulary/words/${w.id}`} className="no-underline text-ink hover:underline">
                          <Mixed>{w.headword}</Mixed>
                        </Link>
                      )}
                    </h2>
                    <IconBtn icon={Volume2} label={`Nghe ${w.headword}`} className="bg-brand-soft text-brand" onClick={() => speak(w.headword, hasHan(w.headword) ? "zh-Hans" : "en", { url: w.audioUsUrl || w.audioUkUrl || undefined })} />
                  </div>
                  {formatIpa(w) && <span className="text-sm text-ink-3">{formatIpa(w)}</span>}
                  <span className="text-base font-semibold">{w.meaningVi}</span>
                  {ex && (
                    <p className="text-[15px] leading-[1.55] text-ink-2">
                      <Mixed>{ex}</Mixed>
                    </p>
                  )}
                  {note && <p className="text-sm leading-[1.5] text-ink-2 p-2.5 rounded-[12px] bg-ground whitespace-pre-line">{note}</p>}
                  <div className="flex items-center justify-between pt-2 mt-auto">
                    <Chip tone={d.tone}>Ôn lại: {d.t}</Chip>
                    <IconBtn icon={Trash2} label={`Xóa ${w.headword} khỏi sổ tay`} onClick={() => setDel(w)} />
                  </div>
                </Card>
              );
            })}
          </div>
          <Pager page={at} take={TAKE} total={q.data.length} onPage={setPage} noun="từ" />
        </>
      )}
      <AddWord open={adding} onClose={() => setAdding(false)} />
      <Modal open={!!del} onClose={() => setDel(null)} title={`Xóa “${del?.headword ?? ""}”?`}>
        <p className="text-base leading-[1.55] text-ink-2">Từ này sẽ rời khỏi sổ tay. Bạn có thể lưu lại bất cứ lúc nào.</p>
        <ModalActions>
          <Btn kind="sec" onClick={() => setDel(null)}>
            Giữ lại
          </Btn>
          <Btn kind="bad" loading={busy} onClick={remove}>
            Xóa từ
          </Btn>
        </ModalActions>
      </Modal>
    </>
  );
}
