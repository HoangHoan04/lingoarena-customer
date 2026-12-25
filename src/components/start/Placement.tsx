"use client";

import { Bar, Btn, Empty, ErrorState, IconBtn, ListRow, Loading, RouteLine, ToggleRow, errorMessage } from "@/components/kit";
import { ExerciseView, SELF_RUN } from "@/components/exercise/ExerciseView";
import { useMyCourses, useSettings } from "@/hooks/useLearn";
import { useRouter } from "@/i18n/routing";
import { LISTENING, SPEAKING } from "@/lib/exercise/mute";
import { toneOf } from "@/lib/lang";
import { stopSpeaking } from "@/lib/speech";
import { placementApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useStartStore } from "@/stores/useStartStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Answer, Exercise } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleHelp, Clock, Compass, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StepFrame } from "./StepFrame";

function useCourse() {
  const my = useMyCourses();
  const stored = useStartStore((s) => s.courseId);
  const course = my.data?.find((c) => c.isActive)?.course ?? my.data?.find((c) => c.course.id === stored)?.course;
  return { my, course };
}

export function PlacementIntro() {
  const { my, course } = useCourse();
  const { noListening, set } = useStartStore();
  const router = useRouter();
  const info = useQuery({ queryKey: ["placement", course?.id], queryFn: () => placementApi.info(course!.id), enabled: !!course, retry: 1 });
  // Khách chưa có tài khoản thì đi từ bước chọn ngôn ngữ
  useEffect(() => {
    const t = setTimeout(() => {
      if (!useAuthStore.getState().isAuthenticated) router.replace("/start/language");
    }, 300);
    return () => clearTimeout(t);
  }, [router]);
  if (my.isPending) return <Loading className="min-h-dvh bg-surface" />;
  if (my.data && !course)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <Empty icon={Compass} title="Chọn khóa học trước" action={<Btn href="/start/language">Chọn khóa học</Btn>}>
          Bài xếp lớp cần biết bạn học tiếng nào.
        </Empty>
      </div>
    );
  const d = info.data;
  const wait = d?.retryAt && new Date(d.retryAt).getTime() > Date.now() ? new Date(d.retryAt) : null;
  const can = d?.available && !wait;
  return (
    <StepFrame
      i={5}
      back="/start/level"
      title="Bài xếp lớp"
      desc="Câu sẽ khó dần rồi dừng khi hệ thống đủ chắc chắn."
      foot={
        <>
          {can && (
            <Btn block size={56} onClick={() => router.push("/placement-test/run")}>
              Bắt đầu
            </Btn>
          )}
          <Btn block kind={can ? "txt" : "pri"} size={can ? 48 : 56} href="/learn">
            {can ? "Học từ đầu, không kiểm tra" : "Vào đường học"}
          </Btn>
        </>
      }
    >
      {info.isPending && !my.isError && <Loading />}
      {(info.isError || my.isError) && <ErrorState error={info.error ?? my.error} onRetry={() => (my.isError ? my.refetch() : info.refetch())} className="py-6" />}
      {can && (
        <>
          <div className="flex flex-col">
            <ListRow icon={Clock} title={`Khoảng ${d.minutes} phút`} desc="Khoảng 12 đến 20 câu" />
            <ListRow icon={Volume2} tone="ok" title="Có câu nghe" desc="Chuẩn bị tai nghe hoặc tắt câu nghe bên dưới" />
            <ListRow icon={CircleHelp} tone="amber" title="Không biết thì bấm “Bỏ qua”" desc="Đoán bừa sẽ khiến bạn vào sai chỗ" />
          </div>
          <ToggleRow title="Bỏ câu nghe" desc="Khi bạn đang ở chỗ ồn" checked={noListening} onChange={(v) => set({ noListening: v })} />
        </>
      )}
      {d && !can && (
        <p className="text-base leading-[1.6] text-ink-2">
          {wait
            ? `Bạn vừa làm bài này. Có thể làm lại từ ngày ${wait.toLocaleDateString("vi-VN")}.`
            : "Khóa này chưa có bài xếp lớp. Bạn học từ đầu, chỗ nào đã biết thì thi vượt đơn vị."}
        </p>
      )}
      {d?.lastResult && (
        <p className="p-4 rounded-[16px] bg-ground text-[15px] leading-[1.55]">
          Lần trước bạn được xếp vào {d.lastResult.sectionTitle}, đơn vị {d.lastResult.unit.order}.
        </p>
      )}
    </StepFrame>
  );
}

export function PlacementRun() {
  const router = useRouter();
  const { my, course } = useCourse();
  const { settings } = useSettings();
  const { noListening, set } = useStartStore();
  const toast = useToastStore((s) => s.addToast);
  const [st, setSt] = useState<{ id: string; ex: Exercise; n: number; confidence: number } | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const started = useRef(false);
  const shown = useRef(0);

  useEffect(() => {
    if (!course || started.current) return;
    started.current = true;
    placementApi.start(course.id).then(
      (r) => setSt({ id: r.id, ex: r.exercise, n: 1, confidence: r.confidence }),
      (e) => setError(e),
    );
  }, [course]);

  const send = async (a: Answer) => {
    if (!st || busy) return;
    setBusy(true);
    stopSpeaking();
    try {
      const r = await placementApi.answer(st.id, { exerciseId: st.ex.id, answer: a, durationMs: Date.now() - shown.current });
      if (r.done) {
        set({ placement: { id: st.id, result: r.result } });
        router.replace("/placement-test/result");
      } else {
        setAnswer(null);
        setSt({ ...st, ex: r.exercise, n: st.n + 1, confidence: r.confidence });
        setBusy(false);
      }
    } catch (e) {
      toast(errorMessage(e, "Chưa gửi được câu trả lời, bạn bấm lại nhé."), "error");
      setBusy(false);
    }
  };
  const hidden = !!st && ((noListening && LISTENING.includes(st.ex.type)) || SPEAKING.includes(st.ex.type));
  useEffect(() => {
    shown.current = Date.now();
    if (hidden) void send({ skipped: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st?.n]);

  if (error || my.isError)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <ErrorState error={error ?? my.error} title="Chưa mở được bài xếp lớp" onRetry={() => window.location.reload()} />
      </div>
    );
  if (!st || hidden) return <Loading label="Đang chọn câu hỏi" className="min-h-dvh bg-surface" />;
  const pc = st.confidence <= 1 ? st.confidence * 100 : st.confidence;
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <header className="flex items-center gap-3 px-4 pt-3.5 lg:pt-5 w-full mx-auto max-w-[860px]">
        <IconBtn icon={X} label="Thoát bài xếp lớp" href="/placement-test" />
        <div className="min-w-0 flex-1">
          <Bar value={Math.max(4, pc)} h={10} label="Độ chắc chắn" />
        </div>
        <span className="text-[13px] font-semibold text-ink-3">Câu {st.n}</span>
      </header>
      <main className="flex flex-col gap-6 px-5 pt-7 pb-6 min-w-0 flex-1 w-full mx-auto max-w-[640px] lg:justify-center">
        <ExerciseView
          key={`${st.ex.id}-${st.n}`}
          ex={st.ex}
          answer={answer}
          setAnswer={setAnswer}
          finish={(a) => void send(a)}
          locked={false}
          ctx={{ tone: toneOf(course), settings }}
        />
      </main>
      <footer className="sticky bottom-0 bg-surface w-full mx-auto max-w-[640px]">
        <form
          className="flex items-center gap-2.5 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (answer) void send(answer);
          }}
        >
          <Btn kind="sec" size={56} disabled={busy} onClick={() => void send({ skipped: true })}>
            Bỏ qua
          </Btn>
          {!SELF_RUN.includes(st.ex.type) && (
            <Btn type="submit" size={56} className="flex-1" disabled={!answer} loading={busy}>
              Câu tiếp theo
            </Btn>
          )}
        </form>
      </footer>
    </div>
  );
}

export function PlacementResultView() {
  const router = useRouter();
  const qc = useQueryClient();
  const placement = useStartStore((s) => s.placement);
  const { course } = useCourse();
  const toast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState<"RESULT" | "BEGINNING" | null>(null);
  if (!placement)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <Empty icon={Compass} title="Chưa có kết quả xếp lớp" action={<Btn href="/placement-test">Làm bài xếp lớp</Btn>} />
      </div>
    );
  const r = placement.result;
  const levels = course?.levels ?? ["A1", "A2", "B1"];
  const at = Math.max(0, levels.indexOf(r.levelCode));
  const accept = async (from: "RESULT" | "BEGINNING", next: string) => {
    setBusy(from);
    try {
      await placementApi.accept(placement.id, from);
      await qc.invalidateQueries({ queryKey: ["learn"] });
      router.push(next);
    } catch (e) {
      toast(errorMessage(e), "error");
      setBusy(null);
    }
  };
  const row = (t: string, l: string[], tone: string): ReactNode =>
    l.length > 0 && (
      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-semibold">{t}</span>
        <div className="flex items-center flex-wrap gap-2">
          {l.map((x) => (
            <span key={x} className={`px-3 py-1.5 rounded-[10px] text-sm font-semibold ${tone}`}>
              {x}
            </span>
          ))}
        </div>
      </div>
    );
  return (
    <div className="flex flex-col min-h-dvh bg-surface text-ink">
      <main className="flex flex-col gap-5.5 px-5 pt-10 min-w-0 flex-1 w-full mx-auto max-w-[520px] sm:justify-center">
        <span className="text-[15px] font-semibold text-ink-2">Bạn bắt đầu ở</span>
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[38px] sm:text-[40px] font-extrabold leading-[1.05]">
          {r.sectionTitle}, đơn vị {r.unit.order}
        </h1>
        <div className="py-1">
          <RouteLine total={levels.length * 2} current={at * 2} tone={toneOf(course)} />
        </div>
        <div className="flex items-center justify-between text-[13px] text-ink-3">
          {levels.map((l) => (
            <span key={l} className={l === r.levelCode ? "font-bold text-ink" : ""}>
              {l}
            </span>
          ))}
        </div>
        <section className="flex flex-col gap-4 p-4.5 rounded-[18px] bg-ground">
          <div className="flex items-center justify-between text-[15px]">
            <span className="font-semibold">Trả lời đúng</span>
            <span className="text-ink-2">
              {r.correct}/{r.answered} câu
            </span>
          </div>
          <Bar value={(r.correct / Math.max(1, r.answered)) * 100} />
          {row("Phần chắc", r.strengths, "bg-ok-soft text-ok")}
          {row("Phần cần thêm", r.weaknesses, "bg-amber-soft text-amber")}
        </section>
        <p className="text-[15px] leading-[1.6] text-ink-2">
          {r.skippedUnits > 0 ? `${r.skippedUnits} đơn vị trước đó đã mở, bạn quay lại ôn lúc nào cũng được. ` : ""}
          Bạn có thể làm lại bài này sau 14 ngày.
        </p>
      </main>
      <footer className="p-5 flex flex-col gap-2 w-full mx-auto max-w-[520px]">
        <Btn block size={56} loading={busy === "RESULT"} onClick={() => void accept("RESULT", "/learn")}>
          Vào học
        </Btn>
        <Btn block kind="txt" loading={busy === "BEGINNING"} onClick={() => void accept("BEGINNING", "/learn/sections")}>
          Chọn điểm bắt đầu khác
        </Btn>
      </footer>
    </div>
  );
}
