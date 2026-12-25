"use client";

import { Btn, ErrorState, Loading } from "@/components/kit";
import { useSettings } from "@/hooks/useLearn";
import { useRouter } from "@/i18n/routing";
import { readMute } from "@/lib/exercise/mute";
import { hasHan, type CourseTone } from "@/lib/lang";
import { sessionApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import type { Session, SessionResult, StartSession } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Finish } from "./Finish";
import { Player, type LocalSummary } from "./Player";

const zhSession = (s?: Session) =>
  !!s?.exercises.some((e) => hasHan(JSON.stringify(e.payload)));

/** Mở phiên học, chạy bài rồi tới các màn hình kết thúc. */
export function SessionRoom({
  start,
  back = "/learn",
  tone: fixedTone,
  unitId,
}: {
  start: StartSession;
  back?: string;
  tone?: CourseTone;
  unitId?: string;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const { settings, query } = useSettings();
  const [round, setRound] = useState(0);
  const [end, setEnd] = useState<{ result: SessionResult | null; local: LocalSummary; pending?: Promise<SessionResult> } | null>(null);
  const key = useMemo(() => ["session", JSON.stringify(start), round], [start, round]);

  const q = useQuery({
    queryKey: key,
    queryFn: () => {
      const m = readMute();
      return sessionApi.start({
        ...start,
        hideListening: !!m.listening || !settings.learning.listeningEnabled || undefined,
        hideSpeaking: !!m.speaking || !settings.learning.speakingEnabled || undefined,
      });
    },
    enabled: authed && !query.isPending,
    staleTime: Infinity,
    gcTime: 0,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const exit = () => {
    void qc.invalidateQueries({ queryKey: ["learn"] });
    router.push(back);
  };

  if (q.isPending) return <Loading label="Đang mở bài" className="min-h-dvh bg-surface" />;
  if (q.isError)
    return (
      <div className="flex flex-col justify-center min-h-dvh bg-surface">
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Chưa mở được bài này" className="pb-3" />
        <div className="flex items-center justify-center">
          <Btn kind="txt" href={back}>
            Quay lại
          </Btn>
        </div>
      </div>
    );
  const session = q.data;
  const tone = fixedTone ?? (zhSession(session) ? "plum" : "brand");
  const unit = unitId ?? session.unitId;
  if (!session.exercises.length)
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-dvh bg-surface text-center px-5">
        <h1 className="font-heading tracking-[-0.01em] text-balance text-[26px] font-extrabold">{start.type === "REVIEW" ? "Chưa có gì để ôn" : "Bài này chưa có câu hỏi"}</h1>
        <p className="text-base leading-[1.55] text-ink-2 max-w-100">
          {start.type === "REVIEW" ? "Học thêm bài mới, từ vừa học sẽ tới đây để ôn." : "Nội dung đang được biên soạn. Bạn chọn bài khác nhé."}
        </p>
        <Btn href={back}>Quay lại</Btn>
      </div>
    );
  if (end)
    return (
      <Finish
        key={round}
        session={session}
        local={end.local}
        first={end.result}
        pending={end.pending}
        tone={tone}
        unitId={unit}
        onExit={exit}
        onRetry={() => {
          setEnd(null);
          setRound((r) => r + 1);
        }}
      />
    );
  return <Player key={session.id} session={session} tone={tone} tipsUnitId={unit} onDone={setEnd} onQuit={exit} />;
}
