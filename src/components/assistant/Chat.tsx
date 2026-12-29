"use client";

import { IconBtn, Loading, Mixed, P, errorMessage, isNotReady } from "@/components/kit";
import { QuotaSheet } from "@/components/billing/QuotaSheet";
import { canListen, listenOnce } from "@/lib/listen";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { assistantApi, errorCode } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { Chat, ChatMessage } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, Copy, Mic, Send, Sparkles, Square, ThumbsDown, ThumbsUp, Volume2 } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { SavePhrase, type Phrase } from "./SavePhrase";
import { useAssistant } from "./store";

const PROMPTS: [string, string][] = [
  ["Giải thích ngữ pháp", "Giải thích giúp mình điểm ngữ pháp này: "],
  ["Sửa bài viết", "Sửa giúp mình đoạn này và nói vì sao sửa:\n"],
  ["Luyện hỏi đáp", "Hỏi mình từng câu ngắn bằng tiếng Anh, sửa lỗi sau mỗi câu trả lời. Chủ đề: "],
  ["Phân tích bẫy đề", "Chỉ ra bẫy trong câu này và cách loại đáp án sai:\n"],
];
const MAX = 2000;

const bold = (t: string): ReactNode =>
  t.split(/(\*\*[^*]+\*\*)/g).map((x, i) =>
    x.startsWith("**") && x.length > 4 ? (
      <b key={i}>
        <Mixed>{x.slice(2, -2)}</Mixed>
      </b>
    ) : (
      <Mixed key={i}>{x.replace(/`/g, "")}</Mixed>
    ),
  );

/** Hiện chữ đậm, danh sách và đoạn trong câu trả lời; không dựng HTML từ máy chủ. */
export function Prose({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: string[] = [];
  let ordered = false;
  const flush = () => {
    if (!list.length) return;
    const Tag = ordered ? "ol" : "ul";
    out.push(
      <Tag key={out.length} className={cn("pl-5.5 flex flex-col gap-1.5", ordered ? "list-decimal" : "list-disc")}>
        {list.map((x, i) => (
          <li key={i}>{bold(x)}</li>
        ))}
      </Tag>,
    );
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const m = /^([-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (m) {
      const o = /\d/.test(m[1]);
      if (list.length && o !== ordered) flush();
      ordered = o;
      list.push(m[2]);
      continue;
    }
    flush();
    if (!line || /^-{3,}$/.test(line)) continue;
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    out.push(h ? <b key={out.length}>{bold(h[1])}</b> : <p key={out.length}>{bold(line)}</p>);
  }
  flush();
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>;
}
const plain = (t: string) => t.replace(/[*`#]/g, "");
/** Đọc tiếng Việt lẫn ngoại ngữ: tách câu theo hệ chữ để giọng đọc đúng. */
const langOf = (t: string) => (/[\u3400-\u9fff]/.test(t) ? "zh-Hans" : /[ăâđêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i.test(t) ? "vi" : "en");

function Answer({ m, onSave }: { m: ChatMessage; onSave: (p: Phrase) => void }) {
  const toast = useToastStore((s) => s.addToast);
  const qc = useQueryClient();
  const [rating, setRating] = useState(m.rating ?? null);
  const [on, setOn] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const rate = (r: "UP" | "DOWN") => {
    const next = rating === r ? null : r;
    const prev = rating;
    setRating(next);
    assistantApi.rate(m.id, next).then(
      () => qc.setQueriesData<Chat>({ queryKey: ["assistant"] }, (c) => c && { ...c, messages: c.messages.map((x) => (x.id === m.id ? { ...x, rating: next } : x)) }),
      () => setRating(prev),
    );
  };
  const hear = () => {
    if (on) {
      stopSpeaking();
      return setOn(false);
    }
    setOn(true);
    speak(plain(m.content), langOf(m.content), { onEnd: () => setOn(false) });
  };
  return (
    <div className="flex flex-col gap-2.5 [max-width:94%] text-base leading-[1.65] items-start">
      <Prose text={m.content} />
      <div className="flex items-center gap-0.5 -ml-2.5">
        <IconBtn icon={Copy} label="Sao chép" size={40} onClick={() => void navigator.clipboard.writeText(plain(m.content)).then(() => toast("Đã chép.", "success"))} />
        <IconBtn icon={on ? Square : Volume2} label={on ? "Dừng đọc" : "Nghe"} size={40} onClick={hear} />
        <IconBtn
          icon={BookmarkPlus}
          label="Lưu vào sổ tay"
          size={40}
          onClick={() => {
            const picked = window.getSelection()?.toString().trim() || /\*\*([^*]{1,80})\*\*/.exec(m.content)?.[1] || "";
            onSave({ text: picked.slice(0, 120), meaningVi: "", note: plain(m.content).slice(0, 400) });
          }}
        />
        <IconBtn icon={ThumbsUp} label="Hữu ích" size={40} aria-pressed={rating === "UP"} onClick={() => rate("UP")} className={cn(rating === "UP" && "text-ok")} />
        <IconBtn icon={ThumbsDown} label="Chưa đúng" size={40} aria-pressed={rating === "DOWN"} onClick={() => rate("DOWN")} className={cn(rating === "DOWN" && "text-bad")} />
      </div>
    </div>
  );
}

/** Khung chat dùng chung cho cửa sổ nhỏ và trang toàn màn hình. */
export function ChatPane({ wide, context }: { wide?: boolean; context?: { path: string; title: string } }) {
  const { chatId, setChat, draft } = useAssistant();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const [text, setText] = useState(draft);
  const [quota, setQuota] = useState(false);
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [mic, setMic] = useState<(() => void) | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const q = useQuery({ queryKey: ["assistant", chatId], queryFn: () => assistantApi.chat(chatId!), enabled: !!chatId, retry: false });
  const send = useMutation({
    mutationFn: (content: string) => assistantApi.send(chatId ?? "new", { content, ...(context && !chatId ? { context } : {}) }),
    onSuccess: (r) => {
      const old = chatId ? qc.getQueryData<Chat>(["assistant", chatId]) : undefined;
      const seen = new Set(r.messages.map((m) => m.id));
      qc.setQueryData<Chat>(["assistant", r.chat.id], { ...r.chat, messages: [...(old?.messages ?? []).filter((m) => !seen.has(m.id)), ...r.messages] });
      setChat(r.chat.id);
      setRemaining(r.remaining ?? null);
      void qc.invalidateQueries({ queryKey: ["assistant-chats"] });
      void qc.invalidateQueries({ queryKey: ["billing", "me"] });
    },
    onError: (e, content) => {
      setText((t) => t || content);
      if (errorCode(e) === "QUOTA_EXCEEDED") return setQuota(true);
      const code = errorCode(e);
      toast(code === "AI_UNAVAILABLE" || isNotReady(e) ? "Trợ lý đang bận. Câu hỏi chưa bị tính lượt, bạn thử lại sau nhé." : errorMessage(e, "Chưa gửi được câu hỏi."), "error");
    },
  });
  const list = q.data?.messages ?? [];
  const pending = send.isPending ? send.variables : null;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [list.length, pending]);
  useEffect(() => () => mic?.(), [mic]);
  const go = (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || send.isPending) return;
    setText("");
    send.mutate(t);
  };
  const talk = () => {
    if (mic) return setMic(null);
    const before = text ? `${text.trim()} ` : "";
    const stop = listenOnce("vi-VN", {
      partial: (t) => setText(before + t),
      end: (_t, err) => {
        setMic(null);
        if (err === "not-allowed") toast("Trình duyệt đang chặn micro.", "error");
      },
    });
    setMic(() => stop);
  };
  return (
    <div className="flex flex-col min-w-0 flex-1 min-h-0">
      <div className="flex flex-col gap-4 min-w-0 flex-1 p-4 sm:p-5 min-h-0 overflow-y-auto" role="log" aria-label="Đoạn chat">
        {(wide || (!list.length && !pending)) && (
          <div className="flex items-center flex-wrap gap-2 sm:gap-2.5">
            {PROMPTS.map(([label, seed]) => (
              <button
                key={label}
                type="button"
                className="h-11 px-4 rounded-full bg-brand-soft text-brand text-[15px] font-semibold"
                onClick={() => {
                  setText(seed);
                  input.current?.focus();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {!chatId && !pending && (
          <div className="flex flex-col gap-2 pt-3">
            <Sparkles size={26} className="text-brand" aria-hidden />
            <P className="text-base">Hỏi về ngữ pháp, từ vựng, bài viết hay cách làm đề. Trợ lý trả lời bằng tiếng Việt và có thể sai, bạn nên đối chiếu khi ôn thi.</P>
          </div>
        )}
        {q.isLoading && <Loading label="Đang mở đoạn chat" />}
        {q.isError && <P>{errorMessage(q.error, "Không mở được đoạn chat này.")}</P>}
        {list.map((m) =>
          m.role === "user" ? (
            <p key={m.id} className="[align-self:flex-end] [max-width:85%] px-4 py-3 rounded-[18px] bg-brand text-on-brand text-base leading-[1.55] whitespace-pre-line break-words">
              {m.content}
            </p>
          ) : (
            <Answer key={m.id} m={m} onSave={setPhrase} />
          ),
        )}
        {pending && (
          <>
            <p className="[align-self:flex-end] [max-width:85%] px-4 py-3 rounded-[18px] bg-brand text-on-brand text-base leading-[1.55] whitespace-pre-line break-words">
              {pending}
            </p>
            <Loading label="Đang viết câu trả lời" className="justify-start py-0" small />
          </>
        )}
        <div ref={end} />
      </div>
      {remaining != null && remaining <= 2 && <p className="text-[13px] text-ink-3 px-4 pb-1">Còn {remaining} lượt hỏi AI hôm nay.</p>}
      <form onSubmit={go} className="flex items-center gap-2 p-3 sm:p-4 border-t border-line-2 items-end">
        <label className="sr-only" htmlFor={wide ? "hoi-lon" : "hoi-nho"}>
          Câu hỏi
        </label>
        <textarea
          ref={input}
          id={wide ? "hoi-lon" : "hoi-nho"}
          rows={Math.min(6, Math.max(1, text.split("\n").length, Math.ceil(text.length / (wide ? 80 : 34))))}
          maxLength={MAX}
          placeholder="Hỏi về bài học"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && go(e)}
          className="min-w-0 flex-1 min-w-0 px-3.5 py-2.75 rounded-[14px] border border-line bg-surface text-ink text-base leading-[1.5] resize-none focus:outline-2 focus:outline-brand"
        />
        {canListen() && <IconBtn icon={mic ? Square : Mic} label={mic ? "Dừng nói" : "Nói câu hỏi"} onClick={talk} size={52} className={cn(mic ? "bg-bad-soft text-bad" : "bg-line-2")} />}
        <button type="submit" aria-label="Gửi" disabled={!text.trim() || send.isPending} className="flex items-center justify-center size-12 flex-none rounded-[14px] bg-brand text-on-brand flex-none disabled:opacity-45">
          <Send size={20} aria-hidden />
        </button>
      </form>
      <QuotaSheet open={quota} onClose={() => setQuota(false)} metric="aiExplain" />
      <SavePhrase phrase={phrase} onClose={() => setPhrase(null)} />
    </div>
  );
}

