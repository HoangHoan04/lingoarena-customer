"use client";

import { Av, Bar, Btn, Card, Empty, ErrorState, Field, GuestGate, H2, IconBtn, ListRow, Modal, ModalActions, P, SkeletonList, Stat, errorMessage } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { courseName } from "@/components/shell/CourseSwitch";
import { useRouter } from "@/i18n/routing";
import { errorCode } from "@/services/v2/http";
import { friendsApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { FriendActivity, FriendRequest } from "@/types/v2";
import { Popover } from "@base-ui/react/popover";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Copy, Ellipsis, Flag, Flame, Share2, Swords, Trophy, UserPlus, UserRound, Users, type LucideIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LeagueTabs, RankRow, agoText, useShare } from "./parts";

const LEARN: Record<string, string> = { en: "Học tiếng Anh", "zh-Hans": "Học tiếng Trung" };

const says = (a: FriendActivity): [LucideIcon, "amber" | "gold" | "violet" | "brand", string] => {
  const d = a.data as { unitName?: string; unitTitle?: string; title?: string; order?: number; days?: number; streak?: number; badge?: string; tierName?: string };
  const n = a.person.name;
  if (a.type === "STREAK") return [Flame, "gold", `${n} học ${d.days ?? d.streak ?? ""} ngày liền`];
  if (a.type === "BADGE") return [Award, "violet", `${n} nhận huy hiệu ${d.title ?? d.badge ?? ""}`];
  if (a.type === "LEAGUE_UP") return [Trophy, "amber", `${n} lên hạng ${d.tierName ?? ""}`];
  return [Flag, "brand", `${n} xong đơn vị ${d.unitName ?? d.unitTitle ?? d.title ?? d.order ?? ""}`];
};

function AddFriend({ open, onClose, code }: { open: boolean; onClose: () => void; code?: string }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const share = useShare();
  const [v, setV] = useState("");
  const add = useMutation({
    mutationFn: () => {
      const t = v.trim();
      return friendsApi.add(/^LINGO-/i.test(t) || /^[A-Z0-9]{4}-?[A-Z0-9]{2,6}$/.test(t) ? { code: t.toUpperCase() } : { username: t.replace(/^@/, "") });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["friends"] });
      toast("Đã gửi lời mời kết bạn.", "success");
      setV("");
      onClose();
    },
  });
  return (
    <Modal open={open} onClose={onClose} title="Thêm bạn" width={440}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (v.trim()) add.mutate();
        }}
      >
        <Field
          label="Mã kết bạn hoặc tên người dùng"
          autoFocus
          autoCapitalize="off"
          autoComplete="off"
          value={v}
          onChange={(e) => {
            setV(e.target.value);
            add.reset();
          }}
          error={add.isError ? errorMessage(add.error, "Không tìm thấy người này.") : undefined}
        />
        <Btn type="submit" block loading={add.isPending} disabled={!v.trim()}>
          Gửi lời mời
        </Btn>
      </form>
      {code && (
        <div className="flex flex-col gap-2.5 p-4.5 rounded-[18px] bg-ground">
          <span className="text-[15px] text-ink-2">Mã của bạn</span>
          <div className="flex items-center flex-wrap justify-between gap-2.5">
            <span className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold [user-select:all]">{code}</span>
            <span className="flex items-center gap-1">
              <IconBtn icon={Copy} label="Sao chép mã" onClick={() => void navigator.clipboard.writeText(code).then(() => toast("Đã chép mã kết bạn.", "success"))} />
              <IconBtn icon={Share2} label="Chia sẻ mã" onClick={() => void share(`Kết bạn với mình trên LingoArena, mã của mình là ${code}.`, "/friends?add=1")} />
            </span>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Requests({ list }: { list: FriendRequest[] }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const act = useMutation({
    mutationFn: (v: [string, boolean]) => friendsApi.respond(...v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["friends"] });
      void qc.invalidateQueries({ queryKey: ["friend-requests"] });
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  return (
    <Card className="flex flex-col gap-4">
      <H2>Lời mời</H2>
      {list.map((r) => (
        <div key={r.id} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Av name={r.person.name} src={r.person.avatarUrl} size={44} />
            <span className="flex flex-col min-w-0 flex-1 gap-0.5 min-w-0">
              <b className="text-base truncate">{r.person.name}</b>
              <span className="text-sm text-ink-2">{LEARN[r.learning ?? ""] ?? agoText(r.createdAt)}</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Btn size={44} className="flex-1" disabled={act.isPending} onClick={() => act.mutate([r.id, true])}>
              Đồng ý
            </Btn>
            <Btn size={44} kind="sec" className="flex-1" disabled={act.isPending} onClick={() => act.mutate([r.id, false])}>
              Từ chối
            </Btn>
          </div>
        </div>
      ))}
    </Card>
  );
}

export function FriendsPage() {
  const sp = useSearchParams();
  const [add, setAdd] = useState(sp.get("add") === "1");
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["friends"], queryFn: friendsApi.list });
  const reqs = useQuery({ queryKey: ["friend-requests"], queryFn: friendsApi.requests });
  const acts = useQuery({ queryKey: ["friend-activity"], queryFn: friendsApi.activity });
  const cheer = useMutation({
    mutationFn: friendsApi.cheer,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friend-activity"] }),
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const list = q.data?.friends ?? [];
  const alone = !list.some((f) => !f.isMe);
  return (
    <GuestGate title="Đăng nhập để kết bạn">
      <PageHead
        title="Bạn bè"
        actions={
          <Btn icon={UserPlus} onClick={() => setAdd(true)}>
            Thêm bạn
          </Btn>
        }
      />
      <LeagueTabs />
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <TwoCol
          side={
            <>
              {!!reqs.data?.incoming.length && <Requests list={reqs.data.incoming} />}
              {!!reqs.data?.outgoing.length && (
                <Card className="flex flex-col gap-1">
                  <H2>Đã mời</H2>
                  {reqs.data.outgoing.map((r) => (
                    <ListRow key={r.id} icon={UserRound} title={r.person.name} desc="Đang chờ trả lời" />
                  ))}
                </Card>
              )}
              <Card className="flex flex-col gap-1">
                <H2>Hoạt động</H2>
                {acts.data?.length ? (
                  acts.data.slice(0, 8).map((a) => {
                    const [icon, tone, text] = says(a);
                    return (
                      <ListRow
                        key={a.id}
                        icon={icon}
                        tone={tone}
                        title={text}
                        desc={agoText(a.at)}
                        right={
                          <Btn kind={a.cheered ? "txt" : "sec"} size={44} disabled={a.cheered || cheer.isPending} onClick={() => cheer.mutate(a.id)}>
                            {a.cheered ? "Đã chúc" : "Chúc mừng"}
                          </Btn>
                        }
                      />
                    );
                  })
                ) : (
                  <P>{acts.isPending ? "Đang tải" : "Khi bạn bè xong đơn vị hoặc giữ chuỗi dài, tin sẽ hiện ở đây."}</P>
                )}
              </Card>
            </>
          }
        >
          <Card className="flex flex-col gap-3 p-3 sm:p-5">
            <H2 className="px-2 pt-1">XP tuần này</H2>
            {alone ? (
              <Empty icon={Users} title="Chưa có bạn nào" action={<Btn onClick={() => setAdd(true)}>Thêm bạn</Btn>}>
                Gửi mã của bạn cho người quen, hoặc nhập mã của họ.
              </Empty>
            ) : (
              <ol className="flex flex-col gap-0.5">
                {list.map((f) => (
                  <RankRow key={f.userId} rank={f.rank} person={f} me={f.isMe} value={`${f.weeklyXp.toLocaleString("vi-VN")} XP`} />
                ))}
              </ol>
            )}
          </Card>
        </TwoCol>
      )}
      <AddFriend open={add} onClose={() => setAdd(false)} code={q.data?.myCode} />
    </GuestGate>
  );
}

const VS = [
  ["weeklyXp", "XP tuần này"],
  ["wordsLearned", "Từ đã học"],
  ["arenaWins", "Trận thắng"],
] as const;
export function FriendPage({ id: username }: { id: string }) {
  const name = decodeURIComponent(username);
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const [ask, setAsk] = useState(false);
  const q = useQuery({ queryKey: ["friend", name], queryFn: () => friendsApi.profile(name), retry: false });
  const p = q.data;
  const add = useMutation({
    mutationFn: () => friendsApi.add({ username: name }),
    onSuccess: () => toast("Đã gửi lời mời kết bạn.", "success"),
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const del = useMutation({
    mutationFn: () => friendsApi.remove(p!.person.userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["friends"] });
      router.replace("/friends");
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  return (
    <GuestGate title="Đăng nhập để xem trang này">
      {q.isPending ? (
        <SkeletonList rows={3} />
      ) : q.isError ? (
        (q.error as { response?: { status?: number } }).response?.status === 404 || errorCode(q.error) ? (
          <Empty icon={UserRound} title="Không xem được trang này" action={<Btn href="/friends">Về Bạn bè</Btn>}>
            Người này không tồn tại, hoặc đã tắt hiện công khai.
          </Empty>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        )
      ) : (
        <>
          <PageHead
            back="/friends"
            title={p!.person.name}
            desc={`Tham gia từ tháng ${new Date(p!.joinedAt).getMonth() + 1}, ${new Date(p!.joinedAt).getFullYear()}`}
            actions={
              p!.isFriend ? (
                <>
                  <Btn icon={Swords} href={`/arena?friend=${p!.person.userId}`}>
                    Mời đấu 1v1
                  </Btn>
                  <Popover.Root>
                    <Popover.Trigger aria-label="Thêm lựa chọn" className="flex items-center justify-center size-12 flex-none rounded-[14px] bg-surface border border-line text-ink">
                      <Ellipsis size={20} aria-hidden />
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Positioner sideOffset={8} align="end" className="z-50">
                        <Popover.Popup className="flex flex-col p-1.5 rounded-[16px] bg-surface border border-line-2 shadow-lg min-w-50">
                          <button type="button" onClick={() => setAsk(true)} className="h-11 px-3.5 rounded-[10px] text-left text-[15px] font-semibold hover:bg-ground">
                            Bỏ kết bạn
                          </button>
                          <button type="button" onClick={() => router.push(`/support/new?subject=${encodeURIComponent(`Báo cáo người dùng ${p!.person.username ?? p!.person.name}`)}`)} className="h-11 px-3.5 rounded-[10px] text-left text-[15px] font-semibold text-bad hover:bg-ground">
                            Báo cáo
                          </button>
                        </Popover.Popup>
                      </Popover.Positioner>
                    </Popover.Portal>
                  </Popover.Root>
                </>
              ) : (
                <Btn icon={UserPlus} loading={add.isPending} disabled={add.isSuccess} onClick={() => add.mutate()}>
                  {add.isSuccess ? "Đã gửi lời mời" : "Kết bạn"}
                </Btn>
              )
            }
          />
          <div className="flex items-center gap-4">
            <Av name={p!.person.name} src={p!.person.avatarUrl} size={72} />
            {p!.person.username && <span className="text-base text-ink-2">@{p!.person.username}</span>}
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4">
            {p!.streak !== undefined && <Stat label="Chuỗi ngày" value={`${p!.streak} ngày`} />}
            {p!.weeklyXp !== undefined && <Stat label="XP tuần" value={p!.weeklyXp.toLocaleString("vi-VN")} />}
            {p!.tierName && <Stat label="Hạng" value={p!.tierName} />}
            {p!.courses?.[0] && <Stat label="Khóa đang học" value={courseName(p!.courses[0].course?.toLang)} />}
          </div>
          {p!.compare ? (
            <Card className="flex flex-col gap-4.5">
              <H2>So với bạn</H2>
              {VS.map(([k, label]) => {
                const [a, b] = p!.compare![k];
                const max = Math.max(a, b, 1);
                return (
                  <div key={k} className="flex flex-col gap-2">
                    <span className="text-[15px] font-semibold">{label}</span>
                    {(
                      [
                        [p!.person.name, a, "amber"],
                        ["Bạn", b, "violet"],
                      ] as const
                    ).map(([n, v, tone]) => (
                      <div key={n} className="flex items-center gap-3">
                        <span className="w-20 text-sm truncate">{n}</span>
                        <span className="min-w-0 flex-1">
                          <Bar value={(v / max) * 100} tone={tone} h={12} />
                        </span>
                        <b className="w-12 text-right tabular-nums text-[15px]">{v.toLocaleString("vi-VN")}</b>
                      </div>
                    ))}
                  </div>
                );
              })}
            </Card>
          ) : (
            !p!.isFriend && <P>Kết bạn để xem hai người đang học tới đâu.</P>
          )}
          <Modal open={ask} onClose={() => setAsk(false)} title={`Bỏ kết bạn với ${p!.person.name}?`} width={420}>
            <P className="text-base">Hai người sẽ không còn thấy hoạt động của nhau. Muốn kết bạn lại thì gửi lời mời mới.</P>
            <ModalActions>
              <Btn kind="sec" onClick={() => setAsk(false)}>
                Thôi
              </Btn>
              <Btn kind="bad" loading={del.isPending} onClick={() => del.mutate()}>
                Bỏ kết bạn
              </Btn>
            </ModalActions>
          </Modal>
        </>
      )}
    </GuestGate>
  );
}
