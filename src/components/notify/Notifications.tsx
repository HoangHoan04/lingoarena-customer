"use client";

import { Btn, Card, Empty, ErrorState, Field, GuestGate, H2, IconTile, Notice, P, Pills, SkeletonList, Toggle, ToggleRow, errorMessage, type Tone } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { SettingsFrame } from "@/components/profile2/Frame";
import { qk, useHome, useSettings } from "@/hooks/useLearn";
import { Link } from "@/i18n/routing";
import { disablePush, enablePush, pushSupported } from "@/lib/push";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notification.service";
import { meApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { UserNotification } from "@/types/notification";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, BellOff, CircleHelp, CreditCard, Layers, PenLine, School, Settings2, Sparkles, Swords, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const LOOK: Record<string, [LucideIcon, Tone]> = {
  GRADING_DONE: [PenLine, "bad"],
  REVIEW_DUE: [Layers, "violet"],
  LEARNING_REMINDER: [Bell, "brand"],
  CLASSROOM: [School, "ok"],
  ARENA: [Swords, "amber"],
  ACHIEVEMENT: [Award, "amber"],
  ORDER: [CreditCard, "brand"],
  SUPPORT: [CircleHelp, "brand"],
  SYSTEM: [Sparkles, "brand"],
};
const BY_GROUP: Record<string, string> = { grading: "GRADING_DONE", classroom: "CLASSROOM", quests: "ACHIEVEMENT", social: "ARENA", billing: "ORDER" };
export type Filter = "all" | "unread" | "class" | "grading";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "unread", label: "Chưa đọc" },
  { value: "class", label: "Lớp học" },
  { value: "grading", label: "Chấm bài" },
];
const WHERE: Record<Filter, Record<string, unknown>> = { all: {}, unread: { isUnread: true }, class: { group: "classroom" }, grading: { group: "grading" } };

/** Trong ngày hiện giờ, trong tuần hiện thứ, cũ hơn hiện ngày. */
export function when(t?: string) {
  if (!t) return "";
  const d = new Date(t);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const gap = Math.round((day(new Date()) - day(d)) / 864e5);
  const two = (n: number) => String(n).padStart(2, "0");
  if (gap <= 0) return `${two(d.getHours())}:${two(d.getMinutes())}`;
  if (gap === 1) return "Hôm qua";
  if (gap < 7) return d.getDay() ? `Thứ ${["", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"][d.getDay()]}` : "Chủ nhật";
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}`;
}

/** Liên kết trong thông báo cũ có thể còn đường dẫn bản 1.0 hoặc cả tên miền. */
const hrefOf = (u?: string | null) => {
  if (!u) return "/notifications";
  if (/^https?:\/\//.test(u)) {
    try {
      const x = new URL(u);
      return x.pathname + x.search;
    } catch {
      return "/notifications";
    }
  }
  return u.startsWith("/") ? u : `/${u}`;
};

export function useRead() {
  const qc = useQueryClient();
  const again = () => {
    void qc.invalidateQueries({ queryKey: ["notifications"] });
    void qc.invalidateQueries({ queryKey: qk.home });
  };
  const one = useMutation({ mutationFn: notificationService.markRead, onSettled: again });
  const all = useMutation({ mutationFn: meApi.readAllNotifications, onSettled: again });
  return { one, all };
}

export function NotiRow({ n, compact, onOpen }: { n: UserNotification; compact?: boolean; onOpen: () => void }) {
  const [Icon, tone] = LOOK[BY_GROUP[n.group ?? ""] ?? n.type] ?? LOOK.SYSTEM;
  return (
    <Link href={hrefOf(n.actionUrl)} onClick={onOpen} className={cn("flex items-center items-start gap-3.5 border-b border-line-2 no-underline text-ink last:border-0", compact ? "p-3.5" : "p-4 sm:p-4.5", !n.readAt && "bg-brand-soft")}>
      <IconTile icon={Icon} tone={tone} size={compact ? 38 : 44} className={cn(!n.readAt && "bg-surface")} />
      <span className="flex flex-col gap-0.75 min-w-0 flex-1">
        <b className={cn("font-semibold leading-[1.4]", compact ? "text-[15px]" : "text-base")}>{n.title}</b>
        {n.body && <span className={cn("text-ink-2 leading-[1.5]", compact ? "text-sm line-clamp-2" : "text-[15px]")}>{n.body}</span>}
      </span>
      <span className="text-sm text-ink-2 whitespace-nowrap">{when(n.createdAt)}</span>
      {!n.readAt && <span role="img" aria-label="Chưa đọc" className="size-2.5 flex-none rounded-full bg-brand mt-1" />}
    </Link>
  );
}

function List() {
  const { data: home } = useHome();
  const toast = useToastStore((s) => s.addToast);
  const [f, setF] = useState<Filter>("all");
  const read = useRead();
  const q = useInfiniteQuery({
    queryKey: ["notifications", f],
    queryFn: ({ pageParam }) => notificationService.mePagination(pageParam, 20, WHERE[f]),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const n = all.reduce((a, p) => a + p.data.length, 0);
      return last.data.length && n < last.total ? n : undefined;
    },
  });
  const rows = (q.data?.pages.flatMap((p) => p.data) ?? []);
  const unread = home?.unreadNotifications ?? 0;
  return (
    <>
      <PageHead
        title="Thông báo"
        actions={
          <>
            <Btn
              kind="sec"
              size={44}
              disabled={!unread && !rows.some((r) => !r.readAt)}
              loading={read.all.isPending}
              onClick={() => read.all.mutate(undefined, { onError: (e) => toast(errorMessage(e, "Chưa đánh dấu được."), "error") })}
            >
              Đánh dấu đã đọc hết
            </Btn>
            <Btn kind="sec" size={44} icon={Settings2} href="/notifications?tab=preferences">
              Tùy chọn
            </Btn>
          </>
        }
      />
      <Pills label="Lọc thông báo" value={f} onChange={setF} items={FILTERS.map((x) => (x.value === "unread" && unread ? { ...x, label: `Chưa đọc ${unread}` } : x))} />
      {q.isPending ? (
        <SkeletonList rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : rows.length ? (
        <>
          <section className="rounded-[20px] overflow-hidden bg-surface border border-line-2">
            {rows.map((n) => (
              <NotiRow key={n.id} n={n} onOpen={() => !n.readAt && read.one.mutate(n.id)} />
            ))}
          </section>
          {q.hasNextPage && (
            <Btn kind="sec" className="self-center" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              Xem thêm
            </Btn>
          )}
        </>
      ) : (
        <Empty icon={Bell} title={f === "unread" ? "Bạn đã đọc hết" : "Chưa có thông báo"}>
          Kết quả chấm bài, bài tập của lớp và lời mời sẽ hiện ở đây.
        </Empty>
      )}
    </>
  );
}

const EVENTS: [string, string, [boolean, boolean]][] = [
  ["grading", "Kết quả chấm bài", [true, true]],
  ["quests", "Thử thách ngày", [true, false]],
  ["classroom", "Lớp học", [true, true]],
  ["social", "Bạn bè và giải đấu", [true, false]],
  ["billing", "Tin về gói đăng ký", [true, false]],
];
const CHANNELS: [string, string][] = [
  ["in_app", "Ứng dụng"],
  ["push", "Đẩy"],
];
const permission = () => (pushSupported() ? Notification.permission : "unsupported");
const usePermission = () =>
  useSyncExternalStore(
    (cb) => {
      window.addEventListener("focus", cb);
      return () => window.removeEventListener("focus", cb);
    },
    permission,
    () => "default" as const,
  );

export function Preferences() {
  const toast = useToastStore((s) => s.addToast);
  const { settings, save } = useSettings();
  const perm = usePermission();
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const r = settings.reminder;
  const q = useQuery({ queryKey: ["noti-prefs"], queryFn: notificationService.preferences });
  const on = (channel: string, event: string, def: boolean) => q.data?.find((x) => x.channel === channel && x.eventType === event)?.isEnabled ?? def;
  const put = useMutation({
    mutationFn: (x: { channel: string; eventType: string; isEnabled: boolean }) => notificationService.upsertPreferences([x]),
    onMutate: (x) => {
      const prev = q.data;
      qc.setQueryData(["noti-prefs"], [...(prev ?? []).filter((p) => !(p.channel === x.channel && p.eventType === x.eventType)), { id: `${x.channel}:${x.eventType}`, ...x }]);
      return { prev };
    },
    onError: (e, _x, ctx) => {
      qc.setQueryData(["noti-prefs"], ctx?.prev);
      toast(errorMessage(e, "Chưa lưu được."), "error");
    },
  });
  const setReminder = (patch: Partial<typeof r>) => save.mutate({ reminder: patch }, { onError: (e) => toast(errorMessage(e, "Chưa lưu được."), "error") });
  const askPush = async () => {
    setAsking(true);
    try {
      const o = await enablePush();
      if (o === "on") toast("Máy này sẽ nhận thông báo đẩy.", "success");
      else if (o === "denied") toast("Trình duyệt đang chặn thông báo.", "error");
      else if (o === "off-server") toast("Thông báo đẩy chưa được bật trên hệ thống.", "error");
      else toast("Trình duyệt này không nhận được thông báo đẩy.", "error");
      return o === "on";
    } catch (e) {
      toast(errorMessage(e, "Chưa bật được thông báo đẩy."), "error");
      return false;
    } finally {
      setAsking(false);
    }
  };
  return (
    <SettingsFrame at="notifications" title="Cài đặt thông báo" back="/notifications">
      <Card className="flex flex-col gap-2.5">
        <H2>Nhắc học</H2>
        <P>Tối đa một lời nhắc mỗi ngày.</P>
        <ToggleRow title="Nhắc học mỗi ngày" desc="Vào giờ bạn hay học" checked={r.enabled} onChange={(v) => setReminder({ enabled: v })} />
        {r.enabled && (
          <>
            <Field key={r.time} label="Giờ nhắc" type="time" defaultValue={r.time} onBlur={(e) => e.target.value && e.target.value !== r.time && setReminder({ time: e.target.value })} wrapClassName="max-w-45 pt-1.5" />
            <ToggleRow
              title="Nhắc bằng thông báo đẩy"
              checked={r.channels.push}
              onChange={async (v) => {
                if (v && !(await askPush())) return;
                setReminder({ channels: { ...r.channels, push: v } });
              }}
            />
            <ToggleRow title="Nhắc bằng email" checked={r.channels.email} onChange={(v) => setReminder({ channels: { ...r.channels, email: v } })} />
          </>
        )}
      </Card>
      <Card className="flex flex-col gap-2.5">
        <H2>Thông báo đẩy trên máy này</H2>
        {perm === "denied" ? (
          <Notice tone="gold" icon={BellOff} title="Trình duyệt đang chặn thông báo">
            Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, chọn Thông báo, đổi thành Cho phép rồi tải lại trang.
          </Notice>
        ) : perm === "unsupported" ? (
          <P>Trình duyệt này không nhận được thông báo đẩy. Trên iPhone, thêm LingoArena vào màn hình chính rồi mở từ đó.</P>
        ) : perm === "granted" ? (
          <div className="flex items-center flex-wrap justify-between gap-2.5">
            <P>Máy này đã cho phép thông báo.</P>
            <div className="flex items-center gap-2">
              <Btn kind="sec" size={44} loading={asking} onClick={() => void askPush()}>
                Đăng ký lại
              </Btn>
              <Btn kind="txt" size={44} onClick={() => void disablePush().then(() => toast("Máy này không nhận thông báo đẩy nữa.", "success"))}>
                Tắt
              </Btn>
            </div>
          </div>
        ) : (
          <div className="flex items-center flex-wrap justify-between gap-2.5">
            <P>Bật để nhận kết quả chấm bài và nhắc học khi không mở trang.</P>
            <Btn size={44} loading={asking} onClick={() => void askPush()}>
              Bật trên máy này
            </Btn>
          </div>
        )}
      </Card>
      <Card className="flex flex-col gap-2.5">
        <H2>Bạn nhận gì, ở đâu</H2>
        {q.isPending ? (
          <SkeletonList rows={4} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : (
          <table className="w-full text-[15px]">
            <caption className="sr-only">Chọn nơi nhận từng loại thông báo</caption>
            <thead>
              <tr className="text-[13px] sm:text-sm text-ink-3">
                <th scope="col" className="text-left font-semibold py-2.5">
                  Loại
                </th>
                {CHANNELS.map(([k, l]) => (
                  <th key={k} scope="col" className="font-semibold py-2.5 w-17.5 sm:w-27.5">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {EVENTS.map(([ev, name, def]) => (
                <tr key={ev} className="border-t border-line-2">
                  <th scope="row" className="text-left font-medium py-3.5 leading-[1.4]">
                    {name}
                  </th>
                  {CHANNELS.map(([ch, l], i) => (
                    <td key={ch}>
                      <span className="flex items-center justify-center">
                        <Toggle label={`${name}, ${l.toLowerCase()}`} checked={on(ch, ev, def[i])} onChange={(v) => put.mutate({ channel: ch, eventType: ev, isEnabled: v })} />
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </SettingsFrame>
  );
}

export function Notifications({ tab }: { tab?: string }) {
  return <GuestGate title="Đăng nhập để xem thông báo">{tab === "preferences" ? <Preferences /> : <List />}</GuestGate>;
}
