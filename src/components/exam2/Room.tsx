"use client";

import { Btn, ErrorState, H1, H2, IconBtn, Loading, Modal, ModalActions, P, Pills, RouteLine, errorMessage } from "@/components/kit";
import { isAnswered } from "@/components/question/AnswerInput";
import { Room } from "@/components/shell";
import { clock } from "@/hooks/useCountdown";
import { useOnline } from "@/hooks/useOnline";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { assessmentService } from "@/services/assessment.service";
import { examApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { PracticeAnswer } from "@/types/question";
import { ArrowLeft, CircleAlert, Flag, LayoutGrid, TimerOff, WifiOff } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StepView } from "./StepView";
import { isOver, local, minutesText, usePaper, type Local, type Paper, type Slot } from "./data";

const httpOf = (e: unknown) => (e as { response?: { status?: number } })?.response?.status;

function Palette({ p, l, at, open, onClose, onGo, onSubmit }: { p: Paper; l: Local; at: number; open: boolean; onClose: () => void; onGo: (s: Slot) => void; onSubmit: () => void }) {
  const [f, setF] = useState("ALL");
  const [now] = useState(() => p.steps[at]?.slots.map((s) => s.id) ?? []);
  const done = (s: Slot) => isAnswered(s.q, l.answers[s.id]);
  const todo = p.slots.filter((s) => !done(s));
  const next = todo.find((s) => s.section >= l.locked);
  const show = (s: Slot) => (f === "TODO" ? !done(s) : f === "FLAG" ? l.flags.includes(s.id) : true);
  return (
    <Modal open={open} onClose={onClose} title="Bảng câu hỏi" sheet width={440}>
      <Pills
        label="Lọc câu"
        value={f}
        onChange={setF}
        items={[
          { value: "ALL", label: "Tất cả" },
          { value: "TODO", label: `Chưa làm ${todo.length}` },
          { value: "FLAG", label: `Gắn cờ ${l.flags.length}` },
        ]}
      />
      <div className="flex flex-col gap-4 max-h-[45dvh] overflow-y-auto p-0.5">
        {p.sections.map((sec, i) => {
          const list = p.slots.filter((s) => s.section === i && show(s));
          if (!list.length) return null;
          return (
            <div key={sec.id || i} className="flex flex-col gap-2.5">
              <h3 className="text-[15px] font-semibold">
                {sec.title}
                {i < l.locked && <span className="font-medium text-ink-3">, đã khóa</span>}
              </h3>
              <div className="grid grid-cols-6 gap-2">
                {list.map((s) => {
                  const flag = l.flags.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={i < l.locked}
                      aria-label={`Câu ${s.no}${done(s) ? ", đã làm" : ""}${flag ? ", gắn cờ" : ""}`}
                      onClick={() => onGo(s)}
                      className={cn("h-11 rounded-[10px] text-[15px] font-semibold tabular-nums disabled:opacity-45", flag ? "bg-gold text-ink-fixed" : done(s) ? "bg-brand text-on-brand" : "bg-surface border border-line text-ink-2", now.includes(s.id) && "outline-2 outline-offset-1 outline-brand")}
                    >
                      {s.no}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center flex-wrap gap-3.5 text-sm text-ink-2">
        {[
          ["bg-brand", "Đã làm"],
          ["bg-gold", "Gắn cờ"],
          ["border-2 border-brand", "Đang xem"],
          ["border border-line", "Chưa làm"],
        ].map(([c, t]) => (
          <span key={t} className="flex items-center gap-2">
            <span className={cn("size-4 flex-none rounded-[5px]", c)} aria-hidden />
            {t}
          </span>
        ))}
      </div>
      <Btn kind="sec" block disabled={!next} onClick={() => next && onGo(next)}>
        Tới câu chưa làm tiếp theo
      </Btn>
      <Btn block onClick={onSubmit}>
        Nộp bài
      </Btn>
    </Modal>
  );
}

function Hall({ p, id }: { p: Paper; id: string }) {
  const router = useRouter();
  const online = useOnline();
  const toast = useToastStore((s) => s.addToast);
  const home = p.exam ? `/practice/${p.exam.slug}` : "/exams";
  const [l, setL] = useState<Local>(() => {
    const had = local.get(id);
    const server = Object.fromEntries(p.slots.filter((s) => isAnswered(s.q, s.row.answer?.answerJson)).map((s) => [s.id, s.row.answer!.answerJson!]));
    return had ? { ...had, answers: { ...server, ...had.answers } } : { answers: server, flags: [], dirty: [], at: 0, sect: { 0: Date.now() }, heard: [], locked: 0 };
  });
  const ref = useRef(l);
  const [now, setNow] = useState(() => Date.now());
  const [ask, setAsk] = useState<"" | "pal" | "exit" | "submit" | "time">("");
  const [gap, setGap] = useState<{ to: number; rest?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef<Promise<"ok" | "later" | "refused"> | null>(null);
  const ended = useRef(false);

  const update = useCallback(
    (f: (v: Local) => Local) => {
      ref.current = f(ref.current);
      local.set(id, ref.current);
      setL(ref.current);
    },
    [id],
  );
  /** Gửi các câu còn chờ. Câu gửi lỗi vẫn nằm lại trong hàng. Trả về "later" khi gửi lại sau thì được. */
  const flush = useCallback((): Promise<"ok" | "later" | "refused"> => {
    const send = async () => {
      let waits = 0;
      while (ref.current.dirty.length) {
        const q = ref.current.dirty[0];
        const a = ref.current.answers[q];
        try {
          await assessmentService.saveAnswer(id, { attemptQuestionId: q, answerJson: a });
        } catch (e) {
          const code = httpOf(e);
          // Vừa có mạng lại, nhiều câu gửi dồn thì máy chủ bảo chờ: chờ rồi gửi tiếp, không bỏ câu nào
          if (code === 429 && waits++ < 40) {
            await new Promise((done) => setTimeout(done, 1500));
            continue;
          }
          return code && code !== 429 && code < 500 ? "refused" : "later";
        }
        // Người học có thể vừa sửa tiếp trong lúc gửi, khi đó giữ câu lại để gửi bản mới
        update((v) => (v.answers[q] === a ? { ...v, dirty: v.dirty.filter((x) => x !== q) } : v));
      }
      return "ok";
    };
    sending.current ??= send().finally(() => {
      sending.current = null;
    });
    return sending.current;
  }, [id, update]);
  const late = useRef<ReturnType<typeof setTimeout>>(undefined);
  const set = (q: string, a: PracticeAnswer) => {
    // Bài nói gửi tiếng xong là đã lưu trên máy chủ, không cần gửi lại
    if ((a as { hasAudio?: boolean }).hasAudio) return update((v) => ({ ...v, answers: { ...v.answers, [q]: a }, dirty: v.dirty.filter((x) => x !== q) }));
    update((v) => ({ ...v, answers: { ...v.answers, [q]: a }, dirty: v.dirty.includes(q) ? v.dirty : [...v.dirty, q] }));
    clearTimeout(late.current);
    late.current = setTimeout(() => void flush(), a.text != null || a.blanks ? 1500 : 250);
  };
  useEffect(() => {
    const a = setInterval(() => setNow(Date.now()), 1000);
    const b = setInterval(() => void flush(), 15_000);
    const c = setInterval(() => assessmentService.heartbeat(id).catch(() => undefined), 30_000);
    return () => [a, b, c].forEach(clearInterval);
  }, [flush, id]);
  useEffect(() => {
    if (online) void flush();
  }, [online, flush]);

  const step = p.steps[Math.min(l.at, p.steps.length - 1)];
  const sect = p.sections[step.section];
  const total = Math.floor((new Date(p.attempt.expiresAt).getTime() - now) / 1000);
  const mine = sect.seconds ? sect.seconds - Math.floor((now - (l.sect[step.section] ?? now)) / 1000) : Infinity;
  const left = Math.max(0, Math.min(total, mine));
  const lastSect = step.section >= p.sections.length - 1;
  const blank = p.slots.filter((s) => !isAnswered(s.q, l.answers[s.id])).length;

  const submit = async () => {
    setBusy(true);
    clearTimeout(late.current);
    if ((await flush()) === "later" && total > 0) {
      setBusy(false);
      return toast(navigator.onLine === false ? "Đang mất mạng. Bài của bạn vẫn nằm trên máy, có mạng rồi nộp lại nhé." : "Còn câu chưa gửi được nên chưa nộp. Bài vẫn nằm trên máy, bạn thử lại sau ít giây nhé.", "warning", 7000);
    }
    try {
      await assessmentService.submit(id);
      local.clear(id);
      router.replace(`/practice/attempts/${id}?new=1`);
    } catch (e) {
      const code = httpOf(e);
      if (code && code !== 429 && code < 500) {
        // Máy chủ đã tự khóa bài khi hết giờ
        local.clear(id);
        return router.replace(`/practice/attempts/${id}?new=1`);
      }
      setBusy(false);
      toast(errorMessage(e, "Chưa nộp được. Bài vẫn được giữ, bạn thử lại nhé."), "error", 7000);
    }
  };
  const enter = (i: number) => {
    const at = p.steps.findIndex((s) => s.section === i);
    update((v) => ({ ...v, at, locked: Math.max(v.locked, i), sect: { ...v.sect, [i]: v.sect[i] ?? Date.now() } }));
    setGap(null);
    setAsk("");
    window.scrollTo(0, 0);
  };
  const go = (at: number) => {
    update((v) => ({ ...v, at }));
    window.scrollTo(0, 0);
  };
  const next = () => {
    if (l.at + 1 >= p.steps.length) return setAsk("submit");
    if (p.steps[l.at + 1].section !== step.section) return setGap({ to: step.section + 1 });
    go(l.at + 1);
  };
  useEffect(() => {
    if (left > 0 || gap || ended.current) return;
    if (total <= 0 || lastSect) {
      ended.current = true;
      setAsk("time");
      void flush();
    } else setAsk("time");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left > 0, !!gap]);

  const flag = () => {
    const ids = step.slots.map((s) => s.id);
    const on = ids.every((x) => l.flags.includes(x));
    update((v) => ({ ...v, flags: on ? v.flags.filter((x) => !ids.includes(x)) : [...new Set([...v.flags, ...ids])] }));
  };
  const keys = useRef<(e: KeyboardEvent) => void>(undefined);
  keys.current = (e) => {
    const t = e.target as HTMLElement;
    if (ask || gap || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    const k = e.key.toUpperCase();
    if (k === "F") flag();
    else if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft" && l.at > 0 && p.steps[l.at - 1].section === step.section) go(l.at - 1);
    else if (step.slots.length === 1) {
      const o = step.slots[0].q.options?.find((x) => x.optionKey === k);
      if (o) set(step.slots[0].id, { optionKey: k });
    }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current?.(e);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const a = step.slots[0].no;
  const z = step.slots.at(-1)!.no;
  const desc = `Câu ${a === z ? a : `${a} đến ${z}`} trên ${p.slots.length}`;
  const title = p.attempt.assessment?.title ?? p.info?.title ?? "Bài thi";

  // Nghỉ chỉ khi đề còn dư giờ, vì đồng hồ tổng của máy chủ không dừng
  if (gap) {
    const to = p.sections[gap.to];
    const need = p.sections.slice(gap.to).reduce((n, s) => n + s.seconds, 0);
    const spare = need > 0 && total - need >= 300;
    const rest = gap.rest ? Math.max(0, 300 - Math.floor((now - gap.rest) / 1000)) : null;
    return (
      <Room title={title} desc={`Xong phần ${p.sections[gap.to - 1].title}`} onExit={() => setAsk("exit")} exitLabel="Thoát phòng thi">
        <div className="flex flex-col items-center justify-center text-center gap-7 min-w-0 flex-1 p-6 sm:p-8">
          <div className="w-full max-w-130">
            <RouteLine total={p.sections.length} current={gap.to} tone={p.exam?.tone} dot={22} thickness={8} />
            <div className="flex items-center justify-between gap-2 pt-3 text-sm font-semibold">
              {p.sections.map((s) => (
                <span key={s.id}>{s.title}</span>
              ))}
            </div>
          </div>
          <H1 className="text-4xl">Tiếp theo: {to.title}</H1>
          <P className="text-[17px] max-w-130">
            {to.count} câu{to.seconds ? ` trong ${minutesText(to.seconds)}` : ""}. {to.instructions || `Phần ${p.sections[gap.to - 1].title} đã khóa, không quay lại được.`}
          </P>
          {rest != null && (
            <span role="timer" className="font-heading tracking-[-0.01em] text-balance text-[48px] font-extrabold tabular-nums">
              {clock(rest)}
            </span>
          )}
          <div className="flex items-center flex-wrap justify-center gap-3">
            <Btn size={56} onClick={() => enter(gap.to)}>
              Bắt đầu {to.title}
            </Btn>
            {spare && rest == null && (
              <Btn size={56} kind="sec" onClick={() => setGap({ ...gap, rest: Date.now() })}>
                Nghỉ 5 phút
              </Btn>
            )}
          </div>
        </div>
        {exit()}
      </Room>
    );
  }
  function exit() {
    return (
      <Modal open={ask === "exit"} onClose={() => setAsk("")} title="Thoát phòng thi?" width={440}>
        <P className="text-base">
          Bài đã lưu. Đồng hồ vẫn chạy, bạn quay lại được trong {minutesText(Math.max(60, total))} nữa.
        </P>
        <ModalActions>
          <Btn kind="sec" onClick={() => router.push(home)}>
            Thoát
          </Btn>
          <Btn onClick={() => setAsk("")}>Làm tiếp</Btn>
        </ModalActions>
      </Modal>
    );
  }
  const essays = p.sections[step.section].steps.filter((s) => s.slots[0].q.questionType?.code === "ESSAY" || s.slots[0].q.typeCode === "ESSAY");
  return (
    <Room
      title={p.sections.length > 1 ? `${title}, ${sect.title}` : title}
      desc={desc}
      onExit={() => setAsk("exit")}
      exitLabel="Thoát phòng thi"
      time={clock(left)}
      timeHot={left <= Math.min(300, sect.seconds ? sect.seconds / 4 : 300)}
      actions={<IconBtn icon={LayoutGrid} label="Bảng câu hỏi" onClick={() => setAsk("pal")} />}
      foot={
        <>
          <Btn kind="sec" className="hidden sm:flex" disabled={l.at === 0 || p.steps[l.at - 1].section !== step.section} onClick={() => go(l.at - 1)}>
            Câu trước
          </Btn>
          <IconBtn icon={ArrowLeft} label="Câu trước" size={52} className="sm:hidden bg-line-2" disabled={l.at === 0 || p.steps[l.at - 1].section !== step.section} onClick={() => go(l.at - 1)} />
          <div className="hidden sm:block min-w-0 flex-1" />
          <IconBtn icon={Flag} label={step.slots.every((s) => l.flags.includes(s.id)) ? "Bỏ cờ" : "Gắn cờ"} size={52} aria-pressed={step.slots.every((s) => l.flags.includes(s.id))} className={step.slots.every((s) => l.flags.includes(s.id)) ? "bg-gold text-ink-fixed" : "bg-line-2"} onClick={flag} />
          <Btn className="flex-1 sm:flex-none" onClick={next}>
            {l.at + 1 >= p.steps.length ? "Nộp bài" : p.steps[l.at + 1].section !== step.section ? "Xong phần này" : p.steps[l.at + 1].slots.length > 1 ? "Nhóm tiếp" : "Câu tiếp"}
          </Btn>
        </>
      }
    >
      <span className="sr-only" role="status">
        {left <= 300 && left > 0 ? "Còn dưới 5 phút" : ""}
      </span>
      {!online && (
        <div role="status" className="flex items-center gap-3 px-4.5 sm:px-6 min-h-13 py-2 bg-gold-soft text-gold-deep text-[15px] font-semibold">
          <WifiOff size={20} aria-hidden className="flex-none" />
          Mất mạng. Bạn cứ làm tiếp{l.dirty.length ? `, ${l.dirty.length} câu đang chờ gửi` : ""}.
        </div>
      )}
      <StepView
        key={step.slots[0].id}
        step={step}
        siblings={essays}
        onJump={(s) => go(p.steps.indexOf(s))}
        c={{ answers: l.answers, set, exam: p.exam, strict: true, upload: async (q, r) => {
          await examApi.saveAudio(id, { attemptQuestionId: q, audioBase64: r.base64, mimeType: r.mimeType, transcript: r.transcript || undefined });
          return { hasAudio: true, transcript: r.transcript };
        }, heard: l.heard, onHeard: (k) => update((v) => ({ ...v, heard: [...v.heard, k] })) }}
      />
      {ask === "pal" && (
        <Palette
          p={p}
          l={l}
          at={l.at}
          open
          onClose={() => setAsk("")}
          onSubmit={() => setAsk("submit")}
          onGo={(s) => {
            if (s.section > step.section) return setGap({ to: step.section + 1 });
            setAsk("");
            go(p.steps.findIndex((x) => x.slots.includes(s)));
          }}
        />
      )}
      {exit()}
      <Modal open={ask === "submit"} onClose={() => !busy && setAsk("")} title="Nộp bài?" width={480}>
        {blank > 0 && (
          <div className="flex items-center gap-3 p-4 rounded-[16px] bg-gold-soft text-gold-deep">
            <CircleAlert className="flex-none" aria-hidden />
            <span className="text-base font-semibold">
              Còn {blank} câu chưa làm{l.flags.length ? `, ${l.flags.length} câu gắn cờ` : ""}
            </span>
          </div>
        )}
        <P className="text-base">{blank ? "Chọn sai không bị trừ điểm, nên thử hết các câu còn lại." : lastSect ? "Bạn đã làm hết các câu." : "Các phần sau sẽ tính là bỏ trống."}</P>
        <ModalActions>
          <Btn kind="sec" disabled={busy} onClick={() => setAsk(blank ? "pal" : "")}>
            {blank ? "Xem lại câu chưa làm" : "Xem lại bài"}
          </Btn>
          <Btn loading={busy} onClick={() => void submit()}>
            Nộp bài
          </Btn>
        </ModalActions>
      </Modal>
      <Modal open={ask === "time"} title={`Hết giờ phần ${sect.title}`} hideTitle dismissible={false} width={420}>
        <div className="flex flex-col items-center text-center gap-3.5">
          <span className="flex items-center justify-center size-18 flex-none rounded-full bg-gold-soft text-gold-deep">
            <TimerOff size={32} aria-hidden />
          </span>
          <H2>Hết giờ{p.sections.length > 1 ? ` phần ${sect.title}` : ""}</H2>
          <P className="text-base">
            Bạn đã làm {step.section >= 0 ? sect.count - p.slots.filter((s) => s.section === step.section && !isAnswered(s.q, l.answers[s.id])).length : 0} trên {sect.count} câu.
          </P>
        </div>
        <Btn block loading={busy} onClick={() => (total <= 0 || lastSect ? void submit() : setGap({ to: step.section + 1 }))}>
          {total <= 0 || lastSect ? "Nộp bài" : "Tiếp tục"}
        </Btn>
      </Modal>
    </Room>
  );
}

export function ExamRoom({ id }: { id: string }) {
  const router = useRouter();
  const q = usePaper(id);
  const over = q.data && isOver(q.data.attempt);
  useEffect(() => {
    if (over) router.replace(`/practice/attempts/${id}`);
  }, [over, id, router]);
  const ready = useMemo(() => q.data && !over && q.data.slots.length > 0, [q.data, over]);
  if (q.isError || (q.data && !over && !q.data.slots.length))
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={q.error} onRetry={() => q.refetch()} title={q.isError ? "Không mở được đề thi" : "Đề này chưa có câu hỏi"} />
      </div>
    );
  return ready ? <Hall key={id} id={id} p={q.data!} /> : <Loading className="min-h-dvh bg-ground" />;
}
