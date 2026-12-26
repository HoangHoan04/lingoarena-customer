"use client";

import { defaultLook, parseLook } from "@/components/persona/people";
import { errorMessage } from "@/components/kit";
import { conversationService } from "@/services/conversation.service";
import { useToastStore } from "@/stores/useToastStore";
import type { AiTutorPersonaApi, ConversationMessageRecord } from "@/types/conversation";
import type { Lang } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

export type Fix = { better: string; why: string };
export type Line = { id: string; mine: boolean; text: string; vi?: string; fix?: Fix; at: number };
export type Prompt = { text: string; vi?: string };

export const personaLang = (p?: AiTutorPersonaApi | null): Lang => (p?.voiceLang?.toLowerCase().startsWith("zh") ? "zh-Hans" : "en");
/** Hình 3D của nhân vật, chưa chọn thì lấy người mặc định theo giới tính. */
export const lookOf = (p?: AiTutorPersonaApi | null) => parseLook(p?.animeId) || defaultLook(p?.gender?.toUpperCase());
export const faceOf = (p?: AiTutorPersonaApi | null) => (p ? p.avatarUrl || `/characters/faces/${lookOf(p).id}.webp` : undefined);
/** Giọng đọc riêng của từng nhân vật. */
export const voiceOf = (p?: AiTutorPersonaApi | null) => ({ rate: Number(p?.speechRate) || 0.95, pitch: Number(p?.speechPitch) || 1, gender: p?.gender });
export const promptsOf = (p?: AiTutorPersonaApi | null): Prompt[] =>
  ((p?.samplePromptsJson ?? []) as Record<string, unknown>[]).map((x) => ({ text: String(x.en ?? x.zh ?? x.text ?? ""), vi: x.vi ? String(x.vi) : undefined })).filter((x) => x.text);

const time = (m: ConversationMessageRecord) => (m.sentAt ? new Date(m.sentAt).getTime() : Date.now());

/** Lời sửa nằm trong câu trả lời của AI, nhưng nói về câu ngay trước đó của người học. */
export function toLines(ms: ConversationMessageRecord[], persona?: AiTutorPersonaApi | null): Line[] {
  const out: Line[] = [];
  for (const m of [...ms].sort((a, b) => time(a) - time(b))) {
    const mine = m.senderRole?.toUpperCase() === "USER";
    const f = m.feedbackJson as { correction?: string; correctedSentence?: string } | null | undefined;
    const prev = out.at(-1);
    if (!mine && prev?.mine && f?.correctedSentence) prev.fix = { better: f.correctedSentence, why: f.correction ?? "" };
    out.push({ id: m.id, mine, text: m.content, vi: m.translationVi ?? undefined, at: time(m) });
  }
  if (!out.some((l) => !l.mine) && persona?.welcomeMessage) out.unshift({ id: "hi", mine: false, text: persona.welcomeMessage, vi: persona.welcomeMessageVi ?? undefined, at: out[0]?.at ?? Date.now() });
  return out;
}

const words = (t: string) => new Set(t.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []);
/** Câu gợi ý được tính là đã nói khi người học dùng phần lớn từ trong câu đó. */
export const tried = (p: Prompt, lines: Line[]) => {
  const w = [...words(p.text)];
  return lines.some((l) => {
    if (!l.mine) return false;
    const has = words(l.text);
    return w.filter((x) => has.has(x)).length >= Math.ceil(w.length * 0.6);
  });
};

export function useTalk(id: string) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["talk", id], queryFn: () => conversationService.getConversation(id), refetchOnWindowFocus: false });
  const [extra, setExtra] = useState<ConversationMessageRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const all = [...(q.data?.messages ?? []), ...extra.filter((e) => !q.data?.messages?.some((m) => m.id === e.id))];

  const send = async (text: string): Promise<ConversationMessageRecord | null> => {
    const content = text.trim();
    if (!content || sending.current) return null;
    sending.current = true;
    setBusy(true);
    const tmp: ConversationMessageRecord = { id: `tmp-${Date.now()}`, conversationId: id, senderRole: "USER", content, sentAt: new Date().toISOString() };
    setExtra((x) => [...x, tmp]);
    try {
      const r = await conversationService.postMessage(id, { content });
      setExtra((x) => [...x.filter((m) => m !== tmp), r, ...(r.aiReply ? [r.aiReply] : [])]);
      if (r.aiError) toast(r.aiError, "warning", 6000);
      return r.aiReply ?? null;
    } catch (e) {
      setExtra((x) => x.filter((m) => m !== tmp));
      toast(errorMessage(e, "Chưa gửi được. Bạn thử lại nhé."), "error", 6000);
      throw e;
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const end = async () => {
    await conversationService.closeConversation(id).catch(() => undefined);
    await qc.invalidateQueries({ queryKey: ["talk", id] });
  };
  const persona = q.data?.persona;
  return { q, persona, lang: personaLang(persona), lines: toLines(all, persona), send, busy, end, closed: q.data?.status === "CLOSED" };
}
