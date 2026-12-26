"use client";

import { Av, Bar, Btn, ErrorState, ListRow, Loading, Mixed, Modal, ModalActions, P, errorMessage } from "@/components/kit";
import { AnswerInput, answerText, isAnswered, typeOf } from "@/components/question/AnswerInput";
import { clock } from "@/hooks/useCountdown";
import { useRouter } from "@/i18n/routing";
import { playErrorSound, playSuccessSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { arenaService, type ArenaMatch, type ArenaParticipant } from "@/services/arena.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { GradeResult, PracticeAnswer, PublicQuestion } from "@/types/question";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { nameOf, rankName, sides, useMyId } from "./Arena";

const Night = ({ children, foot }: { children: React.ReactNode; foot?: React.ReactNode }) => (
  <div className="flex flex-col min-h-dvh bg-night text-on-night">
    <main className="flex flex-col items-center justify-center text-center gap-7.5 min-w-0 flex-1 p-6 w-full max-w-130 mx-auto">{children}</main>
    {foot && <footer className="p-5 pb-7 w-full max-w-130 mx-auto">{foot}</footer>}
  </div>
);

/** Tìm đối thủ: xếp hàng, hỏi lại mỗi 2 giây, quá 45 giây thì mời đấu với máy. */
export function ArenaFind() {
  const sp = useSearchParams();
  const router = useRouter();
  const skill = sp.get("skill") ?? "";
  const mode = sp.get("mode") ?? "RANKED";
  const me = useAuthStore((s) => s.user);
  const toast = useToastStore((s) => s.addToast);
  const [sec, setSec] = useState(0);
  const [found, setFound] = useState<string>();
  const [error, setError] = useState<unknown>();
  const [skip, setSkip] = useState(false);
  const [round, setRound] = useState(0);
  const rating = useQuery({ queryKey: ["arena-rating", skill], queryFn: () => arenaService.rating(skill), enabled: !!skill, retry: false });
  const bot = useMutation({ mutationFn: () => arenaService.practiceMatch(skill, 10, "MEDIUM"), onSuccess: (m) => router.replace(`/arena/match/${m.id}`), onError: (e) => toast(errorMessage(e), "error") });

  useEffect(() => {
    if (!skill) return router.replace("/arena");
    let stop = false;
    let id: string | undefined;
    (async () => {
      try {
        // Chờ một nhịp: trang mở rồi đóng ngay thì không gửi, tránh bị máy chủ coi là bấm trùng
        await new Promise((r) => setTimeout(r, 300));
        if (stop) return;
        let t = await arenaService.queue(skill, mode);
        while (!stop) {
          id = t.id;
          if (t.matchedMatchId) return setFound(t.matchedMatchId);
          await new Promise((r) => setTimeout(r, 2000));
          if (stop) break;
          t = await arenaService.queueTicket(t.id);
          if (t.status === "EXPIRED") t = await arenaService.queue(skill, mode);
        }
      } catch (e) {
        if (!stop) setError(e);
      } finally {
        // Rời hàng khi người chơi bỏ đi giữa chừng
        if (stop && id) void arenaService.cancelQueue(id).catch(() => undefined);
      }
    })();
    return () => {
      stop = true;
    };
  }, [skill, mode, round, router]);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (found) return <Found id={found} />;
  if (error)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState
          error={error}
          title="Chưa vào được hàng đợi"
          onRetry={() => {
            setError(undefined);
            setRound((r) => r + 1);
          }}
        />
      </div>
    );
  const elo = Number(rating.data?.eloRating ?? 0);
  const wide = 50 + Math.floor(sec / 10) * 50;
  return (
    <Night
      foot={
        <Btn kind="sec" block onClick={() => router.replace("/arena")}>
          Hủy
        </Btn>
      }
    >
      <div className="w-full flex items-center" aria-hidden>
        <Av name={me?.displayName || me?.name} src={me?.avatarUrl} tone="violet" size={76} />
        <span className="h-1.5 min-w-0 flex-1 bg-gold" />
        <span className="flex items-center justify-center size-7.5 flex-none rounded-full bg-gold text-ink-fixed flex-none">
          <Search size={16} />
        </span>
        <span className="min-w-0 flex-1 border-t-6 border-dashed border-night-2" />
        <span className="flex items-center justify-center size-19 flex-none rounded-full flex-none border-4 border-dashed border-night-2 font-heading tracking-[-0.01em] text-balance text-3xl font-bold">?</span>
      </div>
      <h1 className="font-heading tracking-[-0.01em] text-balance text-3xl font-extrabold leading-[1.15]">Đang tìm đối thủ</h1>
      <p className="text-[17px] text-night-2" role="status">
        {elo && mode === "RANKED" ? `Elo từ ${(elo - wide).toLocaleString("vi-VN")} đến ${(elo + wide).toLocaleString("vi-VN")}. ` : ""}Đã chờ {clock(sec)}
      </p>
      <Modal open={sec >= 45 && !skip} onClose={() => setSkip(true)} title="Chưa có ai phù hợp" width={400}>
        <P className="text-base">Bạn đấu với máy trước nhé? Trận với máy không tính hạng.</P>
        <ModalActions>
          <Btn kind="sec" onClick={() => setSkip(true)}>
            Chờ thêm
          </Btn>
          <Btn loading={bot.isPending} onClick={() => bot.mutate()}>
            Đấu với máy
          </Btn>
        </ModalActions>
      </Modal>
    </Night>
  );
}

function Found({ id }: { id: string }) {
  const router = useRouter();
  const myId = useMyId();
  const q = useQuery({ queryKey: ["arena-match", id], queryFn: () => arenaService.match(id) });
  const [n, setN] = useState(3);
  const ready = !!q.data;
  useEffect(() => {
    if (!ready) return;
    if (n === 0) return router.replace(`/arena/match/${id}`);
    const t = setTimeout(() => setN(n - 1), 1000);
    return () => clearTimeout(t);
  }, [n, ready, id, router]);
  if (!q.data) return <Night>{q.isError ? <Btn onClick={() => router.replace(`/arena/match/${id}`)}>Vào trận</Btn> : <Loading />}</Night>;
  const { me, foe } = sides(q.data, myId);
  const who = (p?: ArenaParticipant) => (
    <div className="flex flex-col items-center gap-2.5">
      <Av name={nameOf(p)} src={p?.user?.avatarUrl} size={92} tone={p === me ? "violet" : undefined} />
      <b className="text-[19px]">{nameOf(p)}</b>
      {p?.eloBefore != null && <span className="text-night-2">{Number(p.eloBefore).toLocaleString("vi-VN")} Elo</span>}
    </div>
  );
  return (
    <Night>
      <h1 className="sr-only">Đã có đối thủ</h1>
      {who(me)}
      <span role="status" className="font-heading tracking-[-0.01em] text-balance text-[44px] font-extrabold text-gold">
        {n}
      </span>
      {who(foe)}
    </Night>
  );
}

function Versus({ me, foe, a, b }: { me?: ArenaParticipant; foe?: ArenaParticipant; a: number; b?: number }) {
  return (
    <div className="flex items-center justify-between gap-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <Av name={nameOf(me)} src={me?.user?.avatarUrl} tone="violet" size={52} />
        <div className="flex flex-col">
          <b className="text-base">Bạn</b>
          <span className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold tabular-nums">{a}</span>
        </div>
      </div>
      <span className="font-heading tracking-[-0.01em] text-balance text-lg font-bold text-ink-3">với</span>
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex flex-col items-end min-w-0">
          <b className="text-base truncate max-w-32">{nameOf(foe)}</b>
          <span className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold tabular-nums">{b ?? "…"}</span>
        </div>
        <Av name={nameOf(foe)} src={foe?.user?.avatarUrl} size={52} />
      </div>
    </div>
  );
}

type Reply = { a: PracticeAnswer; r?: GradeResult; pts: number };
function Live({ m, onEnd }: { m: ArenaMatch; onEnd: () => void }) {
  const router = useRouter();
  const myId = useMyId();
  const toast = useToastStore((s) => s.addToast);
  const qs = [...(m.matchQuestions ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const { me, foe } = sides(m, myId);
  // Vào lại giữa trận thì tiếp ở câu chưa trả lời
  const [i, setI] = useState(() => Math.min(Number(me?.totalAnswered ?? 0), Math.max(0, qs.length - 1)));
  const [base] = useState(() => Number(me?.score ?? 0));
  const cur = qs[i];
  const limit = Number(cur?.timeLimitSeconds) || 30;
  const [left, setLeft] = useState(limit);
  const [pick, setPick] = useState<PracticeAnswer>();
  const [log, setLog] = useState<Record<string, Reply>>({});
  const [leave, setLeave] = useState(false);
  const [ending, setEnding] = useState(false);
  const t0 = useRef(0);
  const sent = useRef(false);
  const q = cur?.question as PublicQuestion | undefined;
  const mine = cur ? log[cur.id] : undefined;
  const theirs = cur?.answers?.find((x) => x.userId === foe?.userId);
  const foeDone = !foe || !!theirs || foe.isBot || Number(foe.totalAnswered) > i;
  const over = left <= 0;
  const show = !!mine && (foeDone || over);

  const send = async (a: PracticeAnswer) => {
    if (sent.current || !cur) return;
    sent.current = true;
    setPick(a);
    try {
      const r = (await arenaService.answer(m.id, cur.id, a as Record<string, unknown>, Date.now() - t0.current)) as { isCorrect?: boolean; pointsAwarded?: number; grading?: GradeResult };
      setLog((v) => ({ ...v, [cur.id]: { a, pts: Number(r.pointsAwarded ?? 0), r: { ...r.grading, questionId: cur.id, isCorrect: !!r.isCorrect } } }));
      if (r.isCorrect) playSuccessSound();
      else playErrorSound();
    } catch (e) {
      sent.current = false;
      toast(errorMessage(e, "Chưa gửi được câu trả lời, thử lại nhé."), "error");
    }
  };
  const auto = useRef<() => void>(undefined);
  auto.current = () => void send(pick ?? {});
  useEffect(() => {
    t0.current = Date.now();
    sent.current = false;
    const t = setInterval(() => {
      const s = Math.max(0, limit - Math.floor((Date.now() - t0.current) / 1000));
      setLeft(s);
      if (s <= 0) auto.current?.();
    }, 250);
    return () => clearInterval(t);
  }, [i, limit]);
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(async () => {
      if (i + 1 < qs.length) {
        setPick(undefined);
        setLeft(Number(qs[i + 1].timeLimitSeconds) || 30);
        return setI(i + 1);
      }
      setEnding(true);
      await arenaService.finish(m.id).catch(() => undefined);
      onEnd();
    }, 1900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, i]);

  if (!cur || !q) return <ErrorState error={null} title="Trận này không có câu hỏi" onRetry={() => router.replace("/arena")} />;
  const a = base + Object.values(log).reduce((n, x) => n + x.pts, 0);
  // Đấu với máy: máy trả lời sẵn cả trận, nên điểm của máy chỉ hiện khi máy chủ trả theo từng câu
  const byQ = qs.some((x) => x.answers?.length);
  const b = byQ || !foe?.isBot ? Number(foe?.score ?? 0) : undefined;
  const letters = ["SINGLE_CHOICE", "TRUE_FALSE_NG"].includes(typeOf(q)) && q.options?.length;
  const good = mine?.r?.correctAnswerJson as PracticeAnswer | undefined;
  return (
    <div className="flex flex-col min-h-dvh bg-surface">
      <header className="border-b border-line-2">
        <div className="flex flex-col gap-3.5 p-4.5 w-full max-w-160 mx-auto">
          <Versus me={me} foe={foe} a={a} b={b} />
          <Bar value={((i + (show ? 1 : 0)) / qs.length) * 100} tone="gold" h={8} />
          <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
            <button type="button" onClick={() => setLeave(true)} className="flex items-center gap-1.5 text-ink-2 h-8">
              <X size={18} aria-hidden /> Rời trận
            </button>
            <span>
              Câu {i + 1} trên {qs.length}
            </span>
            <span role="timer" className={cn("tabular-nums", left <= 7 && "text-bad")}>
              {left} giây
            </span>
          </div>
        </div>
      </header>
      <main className="flex flex-col justify-center gap-6.5 min-w-0 flex-1 p-5 w-full max-w-160 mx-auto">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[26px] font-bold leading-[1.35] text-center whitespace-pre-line">
          <Mixed>{q.prompt}</Mixed>
        </h1>
        {letters ? (
          <div className="flex flex-col gap-2.5">
            {q.options!.map((o) => {
              const sel = pick?.optionKey === o.optionKey;
              const ok = !!mine && (good?.optionKey === o.optionKey || (sel && mine.r?.isCorrect));
              const bad = !!mine && sel && !mine.r?.isCorrect;
              const foeHere = show && theirs?.optionKey === o.optionKey;
              return (
                <button key={o.optionKey} type="button" disabled={!!pick || !!mine} onClick={() => void send({ optionKey: o.optionKey, value: o.optionKey })} className={cn("flex items-center justify-between gap-3 min-h-15 py-2.5 px-4.5 rounded-[16px] text-lg font-semibold text-left border-2 text-ink", ok ? "border-ok bg-ok-soft" : bad ? "border-bad bg-bad-soft" : sel ? "border-brand bg-brand-soft" : "border-line bg-surface")}>
                  <Mixed>{o.content}</Mixed>
                  <span className={cn("text-[13px] font-semibold text-right", ok ? "text-ok" : bad ? "text-bad" : "text-ink-2")}>{[sel && (mine ? (mine.r?.isCorrect ? `Bạn chọn, đúng, +${mine.pts}` : "Bạn chọn") : "Bạn chọn"), ok && !sel && "Đáp án đúng", foeHere && `${nameOf(foe)} chọn`].filter(Boolean).join(". ")}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <AnswerInput question={q} value={pick} onChange={setPick} result={mine?.r} disabled={!!mine} />
            {!mine && (
              <Btn block disabled={!isAnswered(q, pick)} onClick={() => pick && void send(pick)}>
                Trả lời
              </Btn>
            )}
          </>
        )}
        <p role="status" className="text-center text-[15px] text-ink-2 min-h-6">
          {ending ? "Đang tính kết quả" : mine && !show ? `Đang chờ ${nameOf(foe)}` : mine && over && !isAnswered(q, mine.a) ? "Hết giờ" : ""}
        </p>
      </main>
      <Modal open={leave} onClose={() => setLeave(false)} title="Rời trận đấu?" width={420}>
        <P className="text-base">Các câu còn lại tính là bỏ trống. Bạn vào lại được cho tới khi trận kết thúc.</P>
        <ModalActions>
          <Btn kind="sec" onClick={() => router.replace("/arena")}>
            Rời trận
          </Btn>
          <Btn onClick={() => setLeave(false)}>Đấu tiếp</Btn>
        </ModalActions>
      </Modal>
    </div>
  );
}

function End({ m }: { m: ArenaMatch }) {
  const router = useRouter();
  const myId = useMyId();
  const toast = useToastStore((s) => s.addToast);
  const skill = (m as ArenaMatch & { examStructureId?: string }).examStructureId;
  const { me, foe } = sides(m, myId);
  const ranked = m.matchMode === "RANKED";
  const d = Number(me?.eloChange ?? 0);
  const total = m.matchQuestions?.length ?? m.questionCount;
  const again = useMutation({
    mutationFn: async () => {
      if (foe?.isBot || !foe) return router.replace(`/arena/match/${(await arenaService.practiceMatch(skill!, 10, "MEDIUM")).id}`);
      await arenaService.createChallenge(foe.userId, skill!);
      toast(`Đã mời ${nameOf(foe)} đấu lại.`, "success");
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const wrong = (m.matchQuestions ?? []).filter((x) => x.answers?.some((y) => y.userId === me?.userId && !y.isCorrect));
  const after = Number(me?.eloBefore ?? 0) + d;
  return (
    <div className="flex flex-col min-h-dvh bg-surface w-full">
      <main className="flex flex-col items-center justify-center text-center gap-5.5 min-w-0 flex-1 p-6 w-full max-w-130 mx-auto">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[44px] font-extrabold leading-[1.1]">{me?.result === "WIN" ? "Bạn thắng" : me?.result === "DRAW" ? "Hòa" : `${nameOf(foe)} thắng`}</h1>
        <div className="w-full p-5 rounded-[20px] bg-ground">
          <Versus me={me} foe={foe} a={Number(me?.score ?? 0)} b={Number(foe?.score ?? 0)} />
        </div>
        <div className="grid gap-2.5 w-full grid-cols-2">
          {[
            ranked ? [`${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)}`, "Elo"] : [`${me?.score ?? 0}`, "Điểm"],
            [`${me?.correctCount ?? 0}/${total}`, "Câu đúng"],
          ].map(([a, b]) => (
            <div key={b} className="flex flex-col items-center gap-1 py-4 rounded-[16px] bg-line-2">
              <span className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold tabular-nums">{a}</span>
              <span className="text-sm text-ink-2">{b}</span>
            </div>
          ))}
        </div>
        {ranked && after > 0 && <P>Elo mới {after.toLocaleString("vi-VN")}, bậc {rankName(after)}.</P>}
        {wrong.length > 0 && (
          <div className="w-full text-left">
            {wrong.slice(0, 4).map((x) => (
              <ListRow key={x.id} icon={Check} tone="violet" title={x.question?.prompt || "Câu nghe"} desc={`Đáp án: ${answerText(x.question!, ((x.question as { correctAnswerJson?: PracticeAnswer }).correctAnswerJson ?? { optionKey: x.question?.options?.find((o) => o.isCorrect)?.optionKey }) as PracticeAnswer)}`} />
            ))}
          </div>
        )}
      </main>
      <footer className="flex flex-col gap-2.5 p-5 pb-7 w-full max-w-130 mx-auto">
        <Btn block size={56} onClick={() => (foe?.isBot ? again.mutate() : router.replace(`/arena/find?skill=${skill}&mode=${m.matchMode}`))}>
          Trận tiếp theo
        </Btn>
        {foe && !foe.isBot && (
          <Btn block kind="sec" loading={again.isPending} disabled={again.isSuccess} onClick={() => again.mutate()}>
            {again.isSuccess ? "Đã gửi lời mời" : "Mời đấu lại"}
          </Btn>
        )}
        <Btn block kind="txt" href="/arena">
          Về sảnh
        </Btn>
      </footer>
    </div>
  );
}

export function ArenaMatchPage({ id }: { id: string }) {
  const qc = useQueryClient();
  const [end, setEnd] = useState(false);
  const q = useQuery({
    queryKey: ["arena-match", id],
    queryFn: () => arenaService.match(id),
    // Trận đang chạy: hỏi điểm của đối thủ đều đặn
    refetchInterval: (x) => (x.state.data && x.state.data.status !== "IN_PROGRESS" ? false : 1500),
  });
  const m = q.data;
  const closed = !!m && m.status !== "IN_PROGRESS";
  useEffect(() => {
    if (!closed) return;
    for (const k of [["arena-matches"], ["arena-rating"], ["learn", "home"]]) void qc.invalidateQueries({ queryKey: k });
  }, [closed, qc]);
  const { me } = m ? sides(m) : {};
  const finished = end || (!!m && !!me && me.totalAnswered >= (m.matchQuestions?.length ?? 1) && !closed);
  // Mình xong trước: nhắc máy chủ chốt trận tới khi đối thủ xong hoặc hết giờ
  useEffect(() => {
    if (!finished || closed) return;
    const t = setInterval(() => void arenaService.finish(id).catch(() => undefined), 4000);
    return () => clearInterval(t);
  }, [finished, closed, id]);
  if (q.isError && !m)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-ground">
        <ErrorState error={q.error} title="Không mở được trận này" onRetry={() => q.refetch()} />
      </div>
    );
  if (!m) return <Loading className="min-h-dvh bg-ground" />;
  if (m.status === "CANCELLED")
    return (
      <div className="flex flex-col items-center justify-center text-center gap-4 p-6 min-h-dvh bg-ground">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[32px] font-extrabold">Trận này đã bị hủy</h1>
        <P>Điểm Elo của hai bên được trả lại như trước trận.</P>
        <Btn href="/arena">Về sảnh</Btn>
      </div>
    );
  if (closed) return <End m={m} />;
  if (end)
    return (
      <Night
        foot={
          <Btn kind="sec" block href="/arena">
            Về sảnh
          </Btn>
        }
      >
        <h1 className="font-heading tracking-[-0.01em] text-balance text-3xl font-extrabold">Bạn đã làm xong</h1>
        <p className="text-[17px] text-night-2" role="status">
          Đang chờ đối thủ hoàn thành.
        </p>
      </Night>
    );
  return (
    <Live
      m={m}
      onEnd={() => {
        setEnd(true);
        void q.refetch();
      }}
    />
  );
}
