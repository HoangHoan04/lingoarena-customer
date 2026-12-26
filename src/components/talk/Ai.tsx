"use client";

import { Av, Btn, Card, Chip, Empty, ErrorState, Field, GuestGate, H2, IconBtn, ListRow, Loading, Mixed, P, Skeleton, Stat, Table, errorMessage, type Tone } from "@/components/kit";
import { PageHead, Room } from "@/components/shell";
import { clock } from "@/hooks/useCountdown";
import { useRouter } from "@/i18n/routing";
import { canListen, listenOnce } from "@/lib/listen";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { conversationService } from "@/services/conversation.service";
import { billingApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { AiTutorPersonaApi } from "@/types/conversation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Circle, CircleCheck, Languages, MessagesSquare, Mic, Phone, Send, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { faceOf, personaLang, promptsOf, tried, useTalk, voiceOf } from "./session";

const TONES: Tone[] = ["brand", "ok", "amber", "violet", "bad"];
export const personaTone = (p?: AiTutorPersonaApi | null, i = 0): Tone => (personaLang(p) === "zh-Hans" ? "plum" : TONES[i % TONES.length]);

export function AiHome() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["personas"], queryFn: conversationService.listPersonas });
  const me = useQuery({ queryKey: ["billing-me"], queryFn: billingApi.me, enabled: authed });
  const past = useQuery({ queryKey: ["talks"], queryFn: () => conversationService.paginationAiSessions(0, 5), enabled: authed });
  const [busy, setBusy] = useState("");
  const u = me.data?.usage.find((x) => x.metric === "aiMessages");
  const go = async (p: AiTutorPersonaApi, call: boolean) => {
    if (!authed) return router.push("/login?redirect=/ai-conversation");
    setBusy(p.id + call);
    try {
      const c = await conversationService.startAiSession(p.id);
      router.push(`/ai-conversation/${c.id}${call ? "/call" : ""}`);
    } catch (e) {
      toast(errorMessage(e, "Chưa mở được cuộc nói chuyện."), "error");
      setBusy("");
    }
  };
  return (
    <>
      <PageHead back="/practice" title="Nói chuyện với AI" desc={`Chọn người trò chuyện và tình huống.${u?.limit != null ? ` Hôm nay còn ${Math.max(0, u.limit - u.used)} tin nhắn miễn phí.` : ""}`} />
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56 rounded-[24px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.length ? (
        <Empty icon={MessagesSquare} title="Chưa có nhân vật nào">
          Nhân vật sẽ hiện ở đây khi được mở.
        </Empty>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4.5">
          {q.data.map((p, i) => (
            <section key={p.id} className="flex flex-col gap-4 p-6 rounded-[24px] bg-surface border-2 border-line-2">
              <div className="flex items-center justify-between items-start">
                <Av name={p.name} src={faceOf(p)} tone={personaTone(p, i)} size={72} />
                <IconBtn icon={Volume2} label={`Nghe giọng ${p.name}`} className="bg-line-2" onClick={() => speak(p.welcomeMessage || `Hi, I'm ${p.name}.`, personaLang(p), voiceOf(p))} />
              </div>
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h2 className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold">{p.name}</h2>
                <P>{p.tagline || p.title}</P>
                {(p.accentLabel || !!p.topicsJson?.length) && <span className="text-sm text-ink-3">{[p.accentLabel, ...(p.topicsJson ?? []).slice(0, 2)].filter(Boolean).join(", ")}</span>}
              </div>
              <div className="flex items-center gap-2">
                <Btn kind="sec" size={44} className="flex-1" loading={busy === p.id + false} disabled={!!busy} onClick={() => void go(p, false)}>
                  Nhắn tin
                </Btn>
                <Btn size={44} className="flex-1" icon={Phone} kind={personaLang(p) === "zh-Hans" ? "plum" : "pri"} loading={busy === p.id + true} disabled={!!busy} onClick={() => void go(p, true)}>
                  Gọi
                </Btn>
              </div>
            </section>
          ))}
        </div>
      )}
      {!!past.data?.data.length && (
        <Card>
          <H2>Cuộc nói chuyện gần đây</H2>
          {past.data.data.map((c) => (
            <ListRow key={c.id} href={`/ai-conversation/${c.id}${c.status === "CLOSED" ? "/summary" : ""}`} title={c.persona?.name || c.title || "Trò chuyện"} desc={`${new Date(c.lastMessageAt || c.createdAt || Date.now()).toLocaleDateString("vi-VN")}, ${c.messageCount ?? 0} tin nhắn`} right={c.status === "CLOSED" ? <Chip tone="mute">Đã kết thúc</Chip> : <Chip tone="ok">Đang mở</Chip>} />
          ))}
        </Card>
      )}
    </>
  );
}

const State = ({ q }: { q: ReturnType<typeof useTalk>["q"] }) => (
  <div className="flex flex-col justify-center min-h-dvh bg-ground">{q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được cuộc nói chuyện" /> : <Loading />}</div>
);

export function AiChat({ id }: { id: string }) {
  const router = useRouter();
  const t = useTalk(id);
  const [text, setText] = useState("");
  const [vi, setVi] = useState<string[]>([]);
  const [hear, setHear] = useState(false);
  const off = useRef<(() => void) | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const toast = useToastStore((s) => s.addToast);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [t.lines.length, t.busy]);
  useEffect(
    () => () => {
      off.current?.();
      stopSpeaking();
    },
    [],
  );
  if (!t.q.data) return <State q={t.q} />;
  const zh = t.lang === "zh-Hans";
  const prompts = promptsOf(t.persona);
  const send = (v: string) => {
    setText("");
    t.send(v).catch(() => setText(v));
  };
  const mic = () => {
    if (hear) {
      off.current?.();
      return setHear(false);
    }
    if (!canListen()) return toast("Trình duyệt này chưa nghe được giọng nói. Bạn gõ chữ nhé.", "info");
    stopSpeaking();
    setHear(true);
    off.current = listenOnce(zh ? "zh-CN" : "en-US", {
      partial: setText,
      end: (v, err) => {
        setHear(false);
        if (v) setText(v);
        else if (err === "not-allowed") toast("Bạn chưa cho phép dùng micro. Mở lại trong cài đặt trình duyệt, hoặc gõ chữ.", "warning", 6000);
      },
    });
  };
  const finish = async () => {
    await t.end();
    router.push(`/ai-conversation/${id}/summary`);
  };
  const tasks = prompts.length > 0 && (
    <>
      <H2>Thử nói những câu này</H2>
      {prompts.map((p) => {
        const ok = tried(p, t.lines);
        return (
          <span key={p.text} className={cn("flex items-center items-start gap-2.5 text-base leading-[1.5]", ok && "text-ok")}>
            {ok ? <CircleCheck size={22} aria-label="Đã nói" /> : <Circle size={22} aria-hidden />}
            <span className="flex flex-col">
              {p.vi || p.text}
            </span>
          </span>
        );
      })}
    </>
  );
  return (
    <Room
      title={t.persona?.name ?? "Trò chuyện"}
      desc={t.q.data.topic || t.persona?.tagline || t.persona?.title}
      back="/ai-conversation"
      exitIcon={ArrowLeft}
      exitLabel="Về trang nhân vật"
      actions={
        <>
          <Btn kind="sec" size={44} icon={Phone} href={`/ai-conversation/${id}/call`} disabled={t.closed}>
            Gọi
          </Btn>
          <Btn kind="txt" size={44} className="lg:hidden" onClick={() => void finish()}>
            Kết thúc
          </Btn>
        </>
      }
      className="h-dvh"
      mainClassName="min-h-0"
    >
      <div className="flex items-center items-stretch min-w-0 flex-1">
        <div className="flex flex-col min-w-0 flex-1 min-w-0">
          <div className="flex flex-col gap-4.5 p-4 sm:p-7 min-w-0 flex-1 min-h-0 overflow-y-auto w-full mx-auto max-w-[820px]" aria-live="polite">
            {t.lines.map((l) => (
              <div key={l.id} className={cn("flex flex-col gap-2", l.mine ? "items-end" : "items-stretch")}>
                <div className={cn("flex items-center gap-1.5 max-w-[88%]", l.mine && "self-end")}>
                  <button
                    type="button"
                    onClick={() => !l.mine && speak(l.text, t.lang, voiceOf(t.persona))}
                    aria-label={l.mine ? undefined : `Nghe: ${l.text}`}
                    className={cn("text-left px-4.5 py-3 rounded-[18px] text-[17px] leading-[1.55] max-w-120", l.mine ? cn("text-on-brand", zh ? "bg-plum" : "bg-brand") : "bg-surface border border-line-2")}
                  >
                    <Mixed>{l.text}</Mixed>
                    {vi.includes(l.id) && <span className="block pt-1 text-[15px] text-ink-2">{l.vi}</span>}
                  </button>
                  {!l.mine && l.vi && <IconBtn icon={Languages} size={36} label={vi.includes(l.id) ? "Ẩn bản dịch" : "Dịch"} onClick={() => setVi((v) => (v.includes(l.id) ? v.filter((x) => x !== l.id) : [...v, l.id]))} />}
                </div>
                {l.fix && (
                  <div className="flex flex-col gap-1 max-w-120 p-3.5 rounded-[14px] bg-gold-soft text-[15px] leading-[1.55]">
                    <b>
                      Tự nhiên hơn: “<Mixed>{l.fix.better}</Mixed>”
                    </b>
                    <span>{l.fix.why}</span>
                  </div>
                )}
              </div>
            ))}
            {t.busy && <span role="status" className="text-[15px] text-ink-3">{t.persona?.name} đang viết</span>}
            <div ref={bottom} />
          </div>
          <div className="flex flex-col gap-3 p-3 sm:p-5 bg-surface border-t border-line-2">
            {t.closed ? (
              <div className="flex items-center flex-wrap justify-between gap-3">
                <P>Cuộc nói chuyện này đã kết thúc.</P>
                <Btn href={`/ai-conversation/${id}/summary`}>Xem tổng kết</Btn>
              </div>
            ) : (
              <>
                {prompts.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {prompts
                      .filter((p) => !tried(p, t.lines))
                      .slice(0, 3)
                      .map((p) => (
                        <button key={p.text} type="button" title={p.vi} disabled={t.busy} onClick={() => send(p.text)} className={cn("h-11 px-3.5 rounded-full text-[15px] font-semibold whitespace-nowrap", zh ? "bg-plum-soft text-plum" : "bg-brand-soft text-brand")}>
                          <Mixed>{p.text}</Mixed>
                        </button>
                      ))}
                  </div>
                )}
                <form
                  className="flex items-center gap-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(text);
                  }}
                >
                  <Field label="Tin nhắn" hideLabel wrapClassName="flex-1" placeholder={hear ? "Đang nghe" : zh ? "Viết bằng tiếng Trung" : "Viết bằng tiếng Anh"} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} autoComplete="off" />
                  <IconBtn icon={hear ? Square : Mic} label={hear ? "Dừng nghe" : "Nói"} size={52} className={hear ? "bg-ok-soft text-ok" : "bg-line-2"} onClick={mic} />
                  <IconBtn icon={Send} label="Gửi" size={52} type="submit" disabled={!text.trim() || t.busy} className={cn("text-on-brand", zh ? "bg-plum" : "bg-brand")} />
                </form>
              </>
            )}
          </div>
        </div>
        <aside className="hidden lg:flex flex-col gap-4.5 p-6 w-75 flex-none bg-surface border-l border-line-2 overflow-y-auto">
          {tasks}
          {!t.closed && (
            <Btn kind="sec" onClick={() => void finish()}>
              Kết thúc
            </Btn>
          )}
        </aside>
      </div>
    </Room>
  );
}

export function AiSummary({ id }: { id: string }) {
  const t = useTalk(id);
  if (!t.q.data)
    return (
      <GuestGate>
        {t.q.isError ? <ErrorState error={t.q.error} onRetry={() => t.q.refetch()} /> : <Loading />}
      </GuestGate>
    );
  const mine = t.lines.filter((l) => l.mine);
  const fixes = mine.filter((l) => l.fix);
  const prompts = promptsOf(t.persona);
  const done = prompts.filter((p) => tried(p, t.lines)).length;
  const sec = mine.length ? Math.max(0, (t.lines.at(-1)!.at - mine[0].at) / 1000) : 0;
  return (
    <>
      <PageHead
        back="/ai-conversation"
        title={mine.length ? `Bạn đã nói ${mine.length} câu` : "Bạn chưa nói câu nào"}
        desc={`Nói chuyện với ${t.persona?.name ?? "AI"}, ${clock(sec)}`}
        actions={
          <>
            {!t.closed && (
              <Btn kind="sec" href={`/ai-conversation/${id}`}>
                Nói tiếp
              </Btn>
            )}
            <Btn href="/ai-conversation">Chọn người khác</Btn>
          </>
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
        {prompts.length > 0 && <Stat label="Câu đã thử" value={`${done} trên ${prompts.length}`} />}
        <Stat label="Số câu bạn nói" value={mine.length} />
        <Stat label="Câu nên sửa" value={fixes.length} />
      </div>
      <Card className="flex flex-col gap-2.5">
        <H2>Lần sau nói thế này</H2>
        {fixes.length ? (
          <Table minWidth={560} caption="Câu nên sửa" columns={[{ label: "Bạn nói" }, { label: "Tự nhiên hơn" }, { label: "Vì sao" }]} rows={fixes.map((l) => [l.text, l.fix!.better, l.fix!.why])} />
        ) : (
          <P>{mine.length ? "Không có câu nào cần sửa lần này." : "Nói vài câu rồi quay lại đây xem góp ý."}</P>
        )}
      </Card>
    </>
  );
}
