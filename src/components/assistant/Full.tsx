"use client";

import { Btn, ErrorState, Field, GuestGate, IconBtn, Modal, ModalActions, P, SkeletonList, errorMessage, useMounted } from "@/components/kit";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { assistantApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { Chat, ChatSummary } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Minimize2, PanelLeft, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import { ChatPane } from "./Chat";
import { useAssistant } from "./store";

function byDay(list: ChatSummary[]) {
  const d = new Date();
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const out: [string, ChatSummary[]][] = [
    ["Hôm nay", []],
    ["Tuần này", []],
    ["Cũ hơn", []],
  ];
  for (const c of list) {
    const t = +new Date(c.updatedAt);
    out[t >= today ? 0 : t >= today - 6 * 864e5 ? 1 : 2][1].push(c);
  }
  return out.filter((x) => x[1].length);
}

function Page() {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const { chatId, setChat, setOpen } = useAssistant();
  const [find, setFind] = useState("");
  const [side, setSide] = useState(false);
  const [del, setDel] = useState<ChatSummary | null>(null);
  const q = useQuery({ queryKey: ["assistant-chats"], queryFn: assistantApi.chats });
  const list = (q.data ?? []).filter((c) => c.title.toLowerCase().includes(find.trim().toLowerCase()));
  const title = q.data?.find((c) => c.id === chatId)?.title ?? "Đoạn chat mới";
  const remove = useMutation({
    mutationFn: (id: string) => assistantApi.remove(id),
    onSuccess: (_r, id) => {
      if (id === chatId) setChat(null);
      setDel(null);
      void qc.invalidateQueries({ queryKey: ["assistant-chats"] });
      toast("Đã xóa đoạn chat.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa xóa được."), "error"),
  });
  const save = () => {
    const c = qc.getQueryData<Chat>(["assistant", chatId]);
    if (!c) return;
    const text = [c.title, "", ...c.messages.map((m) => `${m.role === "user" ? "Bạn" : "LingoBot"} (${new Date(m.createdAt).toLocaleString("vi-VN")}):\n${m.content}\n`)].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = `${c.title.replace(/[\\/:*?"<>|]/g, " ").slice(0, 60) || "doan-chat"}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const pick = (id: string | null) => {
    setChat(id);
    setSide(false);
  };
  return (
    <div className="flex items-center items-stretch bg-surface text-ink h-dvh overflow-hidden">
      {side && <button type="button" aria-label="Đóng danh sách" className="fixed inset-0 z-30 bg-[rgba(13,20,42,.5)] lg:hidden" onClick={() => setSide(false)} />}
      <nav aria-label="Đoạn chat" className={cn("flex flex-col gap-2 p-5 bg-ground flex-none w-72.5 overflow-y-auto max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40", !side && "max-lg:hidden")}>
        <Btn icon={Plus} block className="flex-none" onClick={() => pick(null)}>
          Đoạn chat mới
        </Btn>
        <Field label="Tìm đoạn chat" hideLabel icon={Search} placeholder="Tìm đoạn chat" value={find} onChange={(e) => setFind(e.target.value)} wrapClassName="flex-none" />
        {q.isPending ? (
          <SkeletonList rows={4} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : list.length ? (
          byDay(list).map(([label, rows]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-ink-3 pt-3.5 pb-1">{label}</span>
              {rows.map((c) => (
                <span key={c.id} className={cn("flex items-center rounded-[12px]", c.id === chatId ? "bg-brand-soft font-semibold" : "hover:bg-line-2")}>
                  <button type="button" aria-current={c.id === chatId || undefined} onClick={() => pick(c.id)} className="min-w-0 flex-1 min-w-0 h-11.5 pl-3.5 text-left text-[15px] text-ink truncate">
                    {c.title}
                  </button>
                  <IconBtn icon={Trash2} label={`Xóa ${c.title}`} size={40} onClick={() => setDel(c)} className="text-ink-3" />
                </span>
              ))}
            </div>
          ))
        ) : (
          <P className="pt-3 text-[15px]">{find ? "Không thấy đoạn chat nào." : "Đoạn chat của bạn sẽ hiện ở đây."}</P>
        )}
      </nav>
      <main className="flex flex-col min-w-0 flex-1 min-w-0">
        <header className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-6 h-16 sm:h-18 border-b border-line-2 flex-none">
          <IconBtn icon={PanelLeft} label="Danh sách đoạn chat" onClick={() => setSide(true)} className="lg:hidden" />
          <h1 className="font-heading tracking-[-0.01em] text-balance text-lg sm:text-xl font-bold min-w-0 flex-1 truncate">{title}</h1>
          {chatId && <IconBtn icon={Download} label="Tải đoạn chat" onClick={save} />}
          <IconBtn
            icon={Minimize2}
            label="Thu nhỏ"
            className="max-sm:hidden"
            onClick={() => {
              setOpen(true);
              if (window.history.length > 1) router.back();
              else router.push("/learn");
            }}
          />
          <IconBtn icon={X} label="Đóng" className="sm:hidden" onClick={() => (window.history.length > 1 ? router.back() : router.push("/learn"))} />
        </header>
        <div className="flex flex-col min-w-0 flex-1 min-h-0 w-full mx-auto max-w-200">
          <ChatPane key={chatId ?? "new"} wide />
        </div>
      </main>
      <Modal open={!!del} onClose={() => setDel(null)} title="Xóa đoạn chat này?" width={420}>
        <P>“{del?.title}” sẽ bị xóa hẳn, không lấy lại được.</P>
        <ModalActions>
          <Btn kind="sec" onClick={() => setDel(null)}>
            Giữ lại
          </Btn>
          <Btn kind="bad" loading={remove.isPending} onClick={() => del && remove.mutate(del.id)}>
            Xóa
          </Btn>
        </ModalActions>
      </Modal>
    </div>
  );
}

export function AssistantFull() {
  const mounted = useMounted();
  return <GuestGate title="Đăng nhập để hỏi trợ lý AI">{mounted && <Page />}</GuestGate>;
}
