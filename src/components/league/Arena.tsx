"use client";

import { Av, Btn, Card, Chip, ErrorState, Field, GuestGate, H2, IconTile, KV, Modal, P, Segmented, Select, SkeletonList, errorMessage, isNotReady } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { arenaService, type ArenaMatch, type ArenaRoom, type BotLevel } from "@/services/arena.service";
import { questionService } from "@/services/question.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Copy, KeyRound, LoaderCircle, Swords, Zap, type LucideIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LeagueTabs } from "./parts";

export const nameOf = (p?: { isBot?: boolean; user?: { displayName?: string; fullName?: string; username?: string } | null }) => (p?.isBot ? "Máy" : p?.user?.displayName || p?.user?.fullName || p?.user?.username || "Đối thủ");
export const useMyId = () => useAuthStore((s) => s.user?.id);
/** Người chơi là mình, kể cả khi tài khoản trên máy chưa kịp có mã. */
export const sides = (m: ArenaMatch, myId?: string) => {
  const ps = m.participants ?? [];
  const me = ps.find((p) => p.userId === myId) ?? ps.find((p) => !p.isBot);
  return { me, foe: ps.find((p) => p !== me) };
};
export const rankName = (elo: number) => ["Đồng", "Bạc", "Vàng", "Bạch kim", "Kim cương", "Cao thủ", "Đại cao thủ"][Math.max(0, Math.min(6, Math.floor((elo - 900) / 300)))];
const KEY = "la-arena-skill";

function useSkill() {
  const types = useQuery({ queryKey: ["exam-types"], queryFn: questionService.lookupExamTypes, staleTime: 36e5 });
  const [saved, setSaved] = useState<{ type?: string; skill?: string }>({});
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
    } catch {
      /* chưa từng chọn */
    }
  }, []);
  const type = types.data?.find((t) => t.id === saved.type) ?? types.data?.[0];
  const skills = useQuery({ queryKey: ["exam-skills", type?.id], queryFn: () => questionService.lookupSkills(type!.id), enabled: !!type, staleTime: 36e5 });
  const skill = skills.data?.find((s) => s.id === saved.skill) ?? skills.data?.[0];
  const set = (v: { type?: string; skill?: string }) => {
    setSaved(v);
    localStorage.setItem(KEY, JSON.stringify(v));
  };
  return { types: types.data ?? [], type, skills: skills.data ?? [], skill, set, wait: types.isPending || (!!type && skills.isPending) };
}

const LEVELS: [BotLevel, string, string][] = [
  ["EASY", "Dễ", "Máy trả lời chậm và hay sai"],
  ["MEDIUM", "Vừa", "Ngang sức người mới học xong A2"],
  ["HARD", "Khó", "Máy trả lời nhanh, ít sai"],
];
function BotModal({ skill, onClose }: { skill?: string; onClose: () => void }) {
  const router = useRouter();
  const [lv, setLv] = useState<BotLevel>("MEDIUM");
  const go = useMutation({ mutationFn: () => arenaService.practiceMatch(skill!, 10, lv), onSuccess: (m) => router.push(`/arena/match/${m.id}`) });
  return (
    <Modal open onClose={onClose} title="Đấu với máy" width={440}>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Độ khó">
        {LEVELS.map(([v, t, d]) => (
          <button key={v} type="button" role="radio" aria-checked={lv === v} onClick={() => setLv(v)} className={cn("flex flex-col gap-0.75 p-4 rounded-[16px] text-left border-2 text-ink", lv === v ? "border-brand" : "border-line")}>
            <b className="text-base">{t}</b>
            <span className="text-sm text-ink-2">{d}</span>
          </button>
        ))}
      </div>
      {go.isError && <P className="text-bad">{errorMessage(go.error, "Chưa mở được trận.")}</P>}
      <Btn block disabled={!skill} loading={go.isPending} onClick={() => go.mutate()}>
        Bắt đầu
      </Btn>
    </Modal>
  );
}

function RoomModal({ skill, onClose }: { skill?: string; onClose: () => void }) {
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const [tab, setTab] = useState<"new" | "join">("new");
  const [code, setCode] = useState("");
  const [room, setRoom] = useState<ArenaRoom | null>(null);
  const make = useMutation({ mutationFn: () => arenaService.createRoom(skill!), onSuccess: setRoom });
  const join = useMutation({ mutationFn: () => arenaService.joinRoom(code), onSuccess: setRoom });
  const live = useQuery({ queryKey: ["arena-room", room?.id], queryFn: () => arenaService.room(room!.id), enabled: !!room, refetchInterval: 1500 });
  const start = useMutation({ mutationFn: () => arenaService.startRoom(room!.id), onError: (e) => toast(errorMessage(e), "error") });
  const now = live.data ?? room;
  const match = now?.matchId ?? start.data?.matchId;
  useEffect(() => {
    if (match) router.push(`/arena/match/${match}`);
  }, [match, router]);
  const close = () => {
    if (room && !match) void arenaService.leaveRoom(room.id).catch(() => undefined);
    onClose();
  };
  const soon = isNotReady(make.error) || isNotReady(join.error);
  return (
    <Modal open onClose={close} title="Đấu với bạn bè" width={440}>
      {soon ? (
        <P className="text-base">Phòng riêng chưa mở trên máy chủ. Bạn vẫn đấu xếp hạng hoặc đấu với máy được.</P>
      ) : now ? (
        <>
          <div className="flex flex-col items-center gap-2 p-6 rounded-[20px] bg-ground">
            <span className="text-[15px] text-ink-2">Mã phòng</span>
            <span className="font-heading tracking-[-0.01em] text-balance text-[44px] font-extrabold tabular-nums [user-select:all]">{now.code.replace(/^(\d{3})(\d{3})$/, "$1 $2")}</span>
            <Btn kind="sec" size={44} icon={Copy} onClick={() => void navigator.clipboard.writeText(now.code).then(() => toast("Đã chép mã phòng.", "success"))}>
              Sao chép mã
            </Btn>
          </div>
          <div className="flex items-center gap-3" role="status">
            {now.guest ? <Av name={(tab === "new" ? now.guest : now.host).name} src={(tab === "new" ? now.guest : now.host).avatarUrl} /> : <LoaderCircle size={22} className="animate-spin" aria-hidden />}
            <span className="text-[15px] text-ink-2">{!now.guest ? "Đang chờ bạn của bạn vào phòng" : tab === "new" ? `${now.guest.name} đã vào phòng` : `Đang chờ ${now.host.name} bắt đầu`}</span>
          </div>
          {tab === "new" && (
            <Btn block disabled={!now.guest} loading={start.isPending || !!match} onClick={() => start.mutate()}>
              Bắt đầu
            </Btn>
          )}
        </>
      ) : (
        <>
          <Segmented
            value={tab}
            onChange={setTab}
            items={[
              { value: "new", label: "Tạo phòng" },
              { value: "join", label: "Nhập mã" },
            ]}
          />
          {tab === "new" ? (
            <>
              <P className="text-base">Phòng có mã 6 số, mở trong 30 phút. Trận này không tính hạng.</P>
              {make.isError && <P className="text-bad">{errorMessage(make.error)}</P>}
              <Btn block loading={make.isPending} disabled={!skill} onClick={() => make.mutate()}>
                Tạo phòng
              </Btn>
            </>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                join.mutate();
              }}
            >
              <Field
                label="Mã phòng"
                inputMode="numeric"
                autoFocus
                maxLength={7}
                placeholder="6 chữ số"
                className="text-center text-3xl font-heading font-extrabold tracking-[0.2em] h-16"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  join.reset();
                }}
                error={join.isError ? errorMessage(join.error, "Mã không đúng hoặc phòng đã đóng.") : undefined}
              />
              <Btn type="submit" block loading={join.isPending} disabled={code.length !== 6}>
                Vào phòng
              </Btn>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}

function Mode({ icon, tone, title, desc, onClick }: { icon: LucideIcon; tone: "brand" | "violet" | "ok"; title: string; desc: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-start gap-3 p-5 rounded-[20px] bg-surface border border-line-2 text-left text-ink hover:border-line">
      <IconTile icon={icon} tone={tone} size={48} />
      <b className="text-[17px]">{title}</b>
      <span className="text-sm text-ink-2 leading-[1.5]">{desc}</span>
    </button>
  );
}

function Challenges() {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["challenges"], queryFn: arenaService.challenges, retry: false, refetchInterval: (x) => (x.state.error ? false : 15_000) });
  const act = useMutation({
    mutationFn: (v: [string, boolean]) => arenaService.respondChallenge(...v),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ["challenges"] });
      if (r?.matchId) router.push(`/arena/match/${r.matchId}`);
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  if (!Array.isArray(q.data) || !q.data.length) return null;
  return (
    <Card className="flex flex-col gap-3.5">
      <H2>Lời mời đấu</H2>
      {q.data.map((c) => (
        <div key={c.id} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Av name={c.person.name} src={c.person.avatarUrl} />
            <span className="text-base min-w-0 flex-1">
              <b>{c.person.name}</b> mời bạn đấu một trận.
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Btn size={44} className="flex-1" disabled={act.isPending} onClick={() => act.mutate([c.id, true])}>
              Nhận lời
            </Btn>
            <Btn size={44} kind="sec" className="flex-1" disabled={act.isPending} onClick={() => act.mutate([c.id, false])}>
              Để sau
            </Btn>
          </div>
        </div>
      ))}
    </Card>
  );
}

export function ArenaLobby() {
  const router = useRouter();
  const sp = useSearchParams();
  const friend = sp.get("friend");
  const myId = useMyId();
  const toast = useToastStore((s) => s.addToast);
  const { types, type, skills, skill, set, wait } = useSkill();
  const [open, setOpen] = useState<"" | "bot" | "room">("");
  const authed = useAuthStore((s) => s.isAuthenticated);
  const rating = useQuery({ queryKey: ["arena-rating", skill?.id], queryFn: () => arenaService.rating(skill!.id), enabled: authed && !!skill, retry: false });
  const last = useQuery({ queryKey: ["arena-matches"], queryFn: () => arenaService.myMatches(0, 8), enabled: authed });
  const dare = useMutation({
    mutationFn: () => arenaService.createChallenge(friend!, skill!.id),
    onSuccess: () => {
      toast("Đã gửi lời mời. Lời mời có hạn 24 giờ.", "success");
      router.replace("/arena");
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được lời mời."), "error"),
  });
  const find = (mode: string) => skill && router.push(`/arena/find?skill=${skill.id}&mode=${mode}`);
  const elo = Number(rating.data?.eloRating ?? 0);
  const done = (last.data?.data ?? []).filter((m) => m.status === "FINISHED").slice(0, 5);
  return (
    <GuestGate title="Đăng nhập để vào đấu trường">
      <PageHead title="Đấu trường 1v1" desc="Ai đúng và nhanh hơn thì thắng." />
      <LeagueTabs />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr] items-start">
        <div className="flex flex-col gap-4.5 min-w-0">
          {friend && (
            <section className="flex items-center flex-wrap justify-between gap-4 p-5 rounded-[20px] bg-brand-soft">
              <span className="text-base font-semibold min-w-0 flex-1 min-w-50">Mời bạn của bạn đấu một trận, nội dung {[type?.name, skill?.name].filter(Boolean).join(", ")}.</span>
              <Btn icon={Swords} loading={dare.isPending} disabled={!skill} onClick={() => dare.mutate()}>
                Gửi lời mời
              </Btn>
            </section>
          )}
          <Challenges />
          <section className="flex items-center flex-wrap justify-between gap-5 p-6 sm:p-7.5 rounded-[24px] bg-night text-on-night">
            <div className="flex flex-col gap-2 min-w-0 flex-1 min-w-60">
              <h2 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-extrabold">Đấu xếp hạng</h2>
              <p className="text-base leading-[1.55] text-night-2">Gặp người cùng trình độ. Thắng được cộng điểm Elo.</p>
            </div>
            <Btn kind="gold" size={56} disabled={!skill} onClick={() => find("RANKED")}>
              Tìm trận
            </Btn>
          </section>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-4">
            <Mode icon={Zap} tone="brand" title="Đấu nhanh" desc="Không tính hạng, vẫn có XP" onClick={() => find("FRIENDLY")} />
            <Mode icon={Bot} tone="violet" title="Đấu với máy" desc="Ba mức độ khó" onClick={() => setOpen("bot")} />
            <Mode icon={KeyRound} tone="ok" title="Phòng riêng" desc="Mời bạn bằng mã 6 số" onClick={() => setOpen("room")} />
          </div>
          <Card className="flex flex-col gap-1">
            <H2>Trận gần đây</H2>
            {last.isPending ? (
              <SkeletonList rows={3} />
            ) : last.isError ? (
              <ErrorState error={last.error} onRetry={() => last.refetch()} />
            ) : !done.length ? (
              <P className="py-2">Bạn chưa đấu trận nào.</P>
            ) : (
              done.map((m) => {
                const { me, foe } = sides(m, myId);
                const d = Number(me?.eloChange ?? 0);
                const ranked = m.matchMode === "RANKED";
                return (
                  <button key={m.id} type="button" onClick={() => router.push(`/arena/match/${m.id}`)} className="flex items-center gap-3 sm:gap-3.5 py-3 border-b border-line-2 last:border-0 text-left text-ink">
                    <Av name={nameOf(foe)} src={foe?.user?.avatarUrl} size={38} />
                    <span className="min-w-0 flex-1 min-w-0 truncate text-base font-semibold">{nameOf(foe)}</span>
                    <span className="text-[15px] tabular-nums text-ink-2">
                      {me?.score ?? 0} : {foe?.score ?? 0}
                    </span>
                    {ranked ? (
                      <Chip tone={d > 0 ? "ok" : d < 0 ? "bad" : "mute"}>
                        {d > 0 ? "+" : d < 0 ? "−" : ""}
                        {Math.abs(d)} Elo
                      </Chip>
                    ) : (
                      <Chip tone={me?.result === "WIN" ? "ok" : me?.result === "LOSS" ? "bad" : "mute"}>{me?.result === "WIN" ? "Thắng" : me?.result === "LOSS" ? "Thua" : "Hòa"}</Chip>
                    )}
                  </button>
                );
              })
            )}
          </Card>
        </div>
        <div className="flex flex-col gap-4.5 min-w-0">
          <Card className="flex flex-col gap-2.5">
            <span className="text-[15px] text-ink-2">Elo của bạn</span>
            <span className="font-heading tracking-[-0.01em] text-balance text-[52px] font-extrabold leading-[1]">{rating.data ? elo.toLocaleString("vi-VN") : "…"}</span>
            {rating.data && (
              <KV
                rows={[
                  ["Bậc", rankName(elo)],
                  ["Thắng, thua", `${rating.data.wins ?? 0} thắng, ${rating.data.losses ?? 0} thua`],
                ]}
              />
            )}
          </Card>
          <Card className="flex flex-col gap-3.5">
            <H2>Nội dung thi đấu</H2>
            <Select label="Kỳ thi" value={type?.id ?? ""} disabled={wait} options={types.map((t) => ({ value: t.id, label: t.name }))} onChange={(e) => set({ type: e.target.value })} />
            <Select label="Kỹ năng" value={skill?.id ?? ""} disabled={wait || !skills.length} options={skills.length ? skills.map((s) => ({ value: s.id, label: s.name })) : [{ value: "", label: wait ? "Đang tải" : "Chưa có nội dung" }]} onChange={(e) => set({ type: type?.id, skill: e.target.value })} />
          </Card>
        </div>
      </div>
      {open === "bot" && <BotModal skill={skill?.id} onClose={() => setOpen("")} />}
      {open === "room" && <RoomModal skill={skill?.id} onClose={() => setOpen("")} />}
    </GuestGate>
  );
}
