"use client";

import { Area, Btn, Field, Modal, ModalActions } from "@/components/kit";
import { useSaveWord } from "@/hooks/useSaveWord";
import { useState, type FormEvent } from "react";

export type Phrase = { text: string; meaningVi: string; note?: string };

function Form({ init, onClose }: { init: Phrase; onClose: () => void }) {
  const { save } = useSaveWord();
  const [v, setV] = useState(init);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!v.text.trim() || !v.meaningVi.trim()) return;
    setBusy(true);
    const ok = await save({ text: v.text.trim(), meaningVi: v.meaningVi.trim(), note: v.note?.trim() || undefined });
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <form className="flex flex-col gap-3.5" onSubmit={submit}>
      <Field label="Từ hoặc cụm từ" required maxLength={120} value={v.text} onChange={(e) => setV({ ...v, text: e.target.value })} />
      <Field label="Nghĩa tiếng Việt" required maxLength={255} value={v.meaningVi} onChange={(e) => setV({ ...v, meaningVi: e.target.value })} />
      <Area label="Ghi chú" rows={3} maxLength={1000} value={v.note ?? ""} onChange={(e) => setV({ ...v, note: e.target.value })} />
      <ModalActions>
        <Btn kind="sec" onClick={onClose}>
          Thôi
        </Btn>
        <Btn type="submit" loading={busy} disabled={!v.text.trim() || !v.meaningVi.trim()}>
          Lưu vào sổ tay
        </Btn>
      </ModalActions>
    </form>
  );
}

export function SavePhrase({ phrase, onClose }: { phrase: Phrase | null; onClose: () => void }) {
  return (
    <Modal open={!!phrase} onClose={onClose} title="Lưu vào sổ tay" width={460}>
      {phrase && <Form init={phrase} onClose={onClose} />}
    </Modal>
  );
}
