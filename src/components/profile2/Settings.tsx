"use client";

import { Av, Btn, Card, Chip, ErrorState, Field, H2, ListRow, Modal, ModalActions, P, Segmented, Select, Skeleton, ToggleRow, errorMessage, isNotReady } from "@/components/kit";
import { useAppConfig, useSettings } from "@/hooks/useLearn";
import useAuth from "@/hooks/useAuth";
import { Link, useRouter } from "@/i18n/routing";
import { getSocialAuthUrl, mapSessionUser } from "@/lib/auth";
import { setDisplay, setThemeMode } from "@/providers/ThemeProvider";
import { authService } from "@/services/auth.service";
import { accountApi, meApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Me, SettingsPatch } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Globe, Laptop, Mail, Smartphone, Trash2, UserRound, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { REDIRECT_KEY } from "@/components/auth/SocialLogin";
import { AvatarModal } from "./Avatar";
import { SettingsFrame } from "./Frame";
import { Subscription } from "./Subscription";

export type SettingsTab = "info" | "learning" | "privacy" | "security" | "subscription";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: accountApi.me });

/** Lưu ngay khi đổi, không cần nút Lưu. */
function useSave() {
  const toast = useToastStore((s) => s.addToast);
  const { settings, save, query } = useSettings();
  return {
    st: settings,
    query,
    set: (patch: SettingsPatch) => save.mutate(patch, { onError: (e) => toast(errorMessage(e, "Chưa lưu được thay đổi."), "error") }),
  };
}

const zones = () => {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["Asia/Ho_Chi_Minh"];
  }
};
const zoneName = (z: string) => {
  if (z === "Asia/Ho_Chi_Minh" || z === "Asia/Saigon") return "Giờ Việt Nam (GMT+7)";
  const off = new Intl.DateTimeFormat("en", { timeZone: z, timeZoneName: "shortOffset" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value;
  return `${z.replace(/_/g, " ")} (${off})`;
};

function InfoForm({ me }: { me: Me }) {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const { user, token, refreshToken, setAuth } = useAuthStore();
  const [avatar, setAvatar] = useState(false);
  const [v, setV] = useState({
    fullName: me.fullName ?? "",
    displayName: me.displayName ?? "",
    phone: me.phone ?? "",
    dateOfBirth: me.profile?.dateOfBirth?.slice(0, 10) ?? "",
    timezone: me.timezone ?? "Asia/Ho_Chi_Minh",
  });
  const [err, setErr] = useState<Partial<Record<keyof typeof v, string>>>({});
  const put = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV({ ...v, [k]: e.target.value });
    setErr({ ...err, [k]: undefined });
  };
  const refresh = async () => {
    const fresh = await qc.fetchQuery({ queryKey: ["me"], queryFn: accountApi.me });
    if (token) setAuth({ ...user, ...mapSessionUser(fresh) }, token, refreshToken ?? undefined);
    void qc.invalidateQueries({ queryKey: ["me", "stats"] });
  };
  const save = useMutation({
    mutationFn: () =>
      authService.updateProfile({
        fullName: v.fullName.trim(),
        displayName: v.displayName.trim() || v.fullName.trim(),
        timezone: v.timezone,
        ...(v.phone.trim() !== (me.phone ?? "") ? { phone: v.phone.trim() } : {}),
        ...(v.dateOfBirth ? { dateOfBirth: v.dateOfBirth } : {}),
      }),
    onSuccess: async () => {
      toast("Đã lưu thay đổi.", "success");
      await refresh().catch(() => {});
    },
    onError: (e) => toast(errorMessage(e, "Chưa lưu được."), "error"),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof err = {};
    if (v.fullName.trim().length < 2) bad.fullName = "Nhập họ tên từ 2 ký tự.";
    if (v.phone.trim() && !/^\+?[\d\s.-]{9,15}$/.test(v.phone.trim())) bad.phone = "Số điện thoại chưa đúng.";
    if (v.dateOfBirth && new Date(v.dateOfBirth) > new Date()) bad.dateOfBirth = "Ngày sinh chưa đúng.";
    setErr(bad);
    if (!Object.keys(bad).length) save.mutate();
  };
  const list = zones();
  return (
    <Card>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <H2>Thông tin</H2>
        <div className="flex items-center gap-4.5">
          <Av name={me.displayName || me.fullName} src={me.avatarUrl} size={72} tone="violet" />
          <Btn kind="sec" size={44} onClick={() => setAvatar(true)}>
            Đổi ảnh
          </Btn>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Họ tên" required autoComplete="name" value={v.fullName} onChange={put("fullName")} error={err.fullName} />
          <Field label="Tên hiển thị" value={v.displayName} onChange={put("displayName")} hint="Tên người khác thấy trong giải đấu" />
          <Field label="Email" value={me.email} disabled hint={me.emailVerifiedAt ? "Đã xác thực. Cần đổi email thì gửi yêu cầu ở Trợ giúp." : "Cần đổi email thì gửi yêu cầu ở Trợ giúp."} />
          <Field label="Số điện thoại" type="tel" autoComplete="tel" placeholder="Không bắt buộc" value={v.phone} onChange={put("phone")} error={err.phone} />
          <Field label="Ngày sinh" type="date" value={v.dateOfBirth} onChange={put("dateOfBirth")} error={err.dateOfBirth} />
          <Select
            label="Múi giờ"
            value={v.timezone}
            onChange={put("timezone")}
            options={[...new Set([v.timezone, "Asia/Ho_Chi_Minh", ...list])].map((z) => ({ value: z, label: zoneName(z) }))}
          />
        </div>
        <Btn type="submit" loading={save.isPending} className="self-start">
          Lưu thay đổi
        </Btn>
      </form>
      <AvatarModal open={avatar} onClose={() => setAvatar(false)} name={me.displayName || me.fullName || me.email} src={me.avatarUrl} onSaved={refresh} />
    </Card>
  );
}

function Info() {
  const q = useMe();
  const { logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <SettingsFrame at="info" title="Cài đặt">
      {q.isError ? <ErrorState error={q.error} onRetry={() => void q.refetch()} /> : q.data ? <InfoForm me={q.data} /> : <Skeleton className="h-100" />}
      <Card className="flex items-center flex-wrap justify-between gap-3.5">
        <div className="flex flex-col gap-1">
          <H2>Đăng xuất</H2>
          <P>Tiến độ được lưu theo tài khoản, đăng nhập lại là thấy.</P>
        </div>
        <Btn
          kind="sec"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            await logout();
            router.push("/login");
          }}
        >
          Đăng xuất
        </Btn>
      </Card>
    </SettingsFrame>
  );
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-2.5">
    <span className="text-[15px] font-semibold">{label}</span>
    {children}
  </div>
);

function Learning() {
  const { st, set } = useSave();
  const { learning: l, display: d } = st;
  const learn = (p: SettingsPatch["learning"]) => set({ learning: p });
  const show = (p: Partial<typeof d>) => {
    const next = { ...d, ...p };
    if (p.theme) setThemeMode(p.theme);
    setDisplay(next);
    set({ display: p });
  };
  return (
    <SettingsFrame at="learning" title="Cài đặt học" desc="Mọi thay đổi được lưu ngay.">
      <Card className="flex flex-col gap-4.5">
        <H2>Mục tiêu và bài học</H2>
        <Row label="Mục tiêu mỗi ngày">
          <Segmented label="Mục tiêu mỗi ngày" value={String(l.dailyGoalXp)} onChange={(v) => learn({ dailyGoalXp: Number(v) })} items={[10, 20, 30, 50].map((x) => ({ value: String(x), label: `${x} XP` }))} />
        </Row>
        <div>
          <ToggleRow title="Âm thanh khi đúng, sai" checked={l.soundEffects} onChange={(v) => learn({ soundEffects: v })} />
          <ToggleRow title="Tự phát âm thanh từ mới" checked={l.autoPlayAudio} onChange={(v) => learn({ autoPlayAudio: v })} />
          <ToggleRow title="Có câu nghe" desc="Tắt khi ở nơi không nghe được" checked={l.listeningEnabled} onChange={(v) => learn({ listeningEnabled: v })} />
          <ToggleRow title="Có câu nói" desc="Tắt khi ở nơi không nói được" checked={l.speakingEnabled} onChange={(v) => learn({ speakingEnabled: v })} />
          <ToggleRow title="Rung nhẹ trên điện thoại" checked={l.haptics} onChange={(v) => learn({ haptics: v })} />
        </div>
        <Row label="Giọng đọc tiếng Anh">
          <Segmented label="Giọng đọc tiếng Anh" value={l.accent} onChange={(v) => learn({ accent: v })} items={[{ value: "US", label: "Anh Mỹ" }, { value: "UK", label: "Anh Anh" }]} />
        </Row>
      </Card>
      <Card className="flex flex-col gap-4.5">
        <H2>Tiếng Trung</H2>
        <Row label="Pinyin">
          <Segmented
            label="Pinyin"
            value={l.pinyinMode}
            onChange={(v) => learn({ pinyinMode: v })}
            items={[
              { value: "ALWAYS", label: "Luôn hiện" },
              { value: "NEW_ONLY", label: "Từ mới" },
              { value: "OFF", label: "Tắt" },
            ]}
          />
        </Row>
        <Row label="Kiểu chữ">
          <Segmented label="Kiểu chữ" value={l.script} onChange={(v) => learn({ script: v })} items={[{ value: "SIMPLIFIED", label: "Giản thể" }, { value: "TRADITIONAL", label: "Phồn thể" }]} />
        </Row>
      </Card>
      <Card className="flex flex-col gap-4.5">
        <H2>Hiển thị</H2>
        <Row label="Giao diện">
          <Segmented
            label="Giao diện"
            value={d.theme}
            onChange={(v) => show({ theme: v })}
            items={[
              { value: "SYSTEM", label: "Theo máy" },
              { value: "LIGHT", label: "Sáng" },
              { value: "DARK", label: "Tối" },
            ]}
          />
        </Row>
        <Row label="Cỡ chữ">
          <Segmented
            label="Cỡ chữ"
            value={d.fontSize}
            onChange={(v) => show({ fontSize: v })}
            items={[
              { value: "S", label: "Nhỏ" },
              { value: "M", label: "Vừa" },
              { value: "L", label: "Lớn" },
            ]}
          />
        </Row>
        <ToggleRow title="Giảm chuyển động" checked={d.reduceMotion} onChange={(v) => show({ reduceMotion: v })} />
      </Card>
    </SettingsFrame>
  );
}

function Privacy() {
  const { st, set } = useSave();
  const p = st.privacy;
  const toast = useToastStore((s) => s.addToast);
  const { data: config } = useAppConfig();
  const [ask, setAsk] = useState<"voice" | "account" | null>(null);
  const me = useMe();
  const priv = (x: SettingsPatch["privacy"]) => set({ privacy: x });
  const days = config?.voice?.recordingRetentionDays;
  const wipe = useMutation({
    mutationFn: meApi.deleteRecordings,
    onSuccess: () => {
      setAsk(null);
      toast("Đã xóa mọi bản ghi âm.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa xóa được."), "error"),
  });
  const dump = useMutation({
    mutationFn: meApi.exportData,
    onSuccess: (data) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = "lingoarena-du-lieu-cua-toi.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("Đã tải dữ liệu về máy.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa tải được dữ liệu."), "error"),
  });
  return (
    <SettingsFrame at="privacy" title="Quyền riêng tư">
      <Card className="flex flex-col gap-1">
        <H2>Ai thấy gì</H2>
        <ToggleRow title="Hiện tôi trong giải đấu tuần" desc="Tắt thì bạn không vào nhóm xếp hạng" checked={p.showInLeague} onChange={(v) => priv({ showInLeague: v })} />
        <ToggleRow title="Hiện tôi trong bảng xếp hạng chung" checked={p.publicLeaderboard} onChange={(v) => priv({ publicLeaderboard: v })} />
        <ToggleRow title="Cho người khác tìm bằng tên" desc="Tắt thì chỉ kết bạn bằng mã" checked={p.discoverable} onChange={(v) => priv({ discoverable: v })} />
        <ToggleRow title="Bạn bè thấy hoạt động học" checked={p.shareActivity} onChange={(v) => priv({ shareActivity: v })} />
      </Card>
      <Card className="flex flex-col gap-1.5">
        <H2>Giọng nói</H2>
        <P>Bản ghi âm chỉ dùng để chấm phát âm và bài nói.</P>
        <ToggleRow title="Cho phép gửi giọng nói để chấm" desc="Tắt thì các câu nói sẽ được bỏ qua" checked={p.voiceConsent} onChange={(v) => priv(v ? { voiceConsent: true } : { voiceConsent: false, keepRecordings: false, allowVoiceImprovement: false })} />
        <ToggleRow title="Lưu bản ghi để nghe lại" disabled={!p.voiceConsent} desc={days ? `Tự xóa sau ${days} ngày` : "Bạn xóa được bất cứ lúc nào"} checked={p.keepRecordings} onChange={(v) => priv({ keepRecordings: v })} />
        <ToggleRow title="Cho phép dùng để cải thiện chấm điểm" disabled={!p.voiceConsent} desc="Đã bỏ tên khỏi bản ghi" checked={p.allowVoiceImprovement} onChange={(v) => priv({ allowVoiceImprovement: v })} />
        <Btn kind="sec" size={44} className="text-bad mt-2.5 self-start" onClick={() => setAsk("voice")}>
          Xóa mọi bản ghi
        </Btn>
      </Card>
      <Card className="flex flex-col gap-1">
        <H2>Dữ liệu của bạn</H2>
        <ListRow
          icon={Download}
          title="Tải dữ liệu"
          desc="Một tệp gồm hồ sơ, tiến độ và bài làm của bạn"
          right={
            <Btn kind="sec" size={44} loading={dump.isPending} onClick={() => dump.mutate()}>
              Tải về
            </Btn>
          }
        />
        <ListRow
          icon={Trash2}
          tone="bad"
          title="Xóa tài khoản"
          desc="Không khôi phục được"
          right={
            <Btn kind="sec" size={44} className="text-bad" onClick={() => setAsk("account")}>
              Xóa
            </Btn>
          }
        />
      </Card>
      <Modal open={ask === "voice"} onClose={() => setAsk(null)} title="Xóa mọi bản ghi âm?" width={440}>
        <P>Bạn sẽ không nghe lại được các bài nói đã làm. Điểm và góp ý vẫn giữ.</P>
        <ModalActions>
          <Btn kind="sec" onClick={() => setAsk(null)}>
            Giữ lại
          </Btn>
          <Btn kind="bad" loading={wipe.isPending} onClick={() => wipe.mutate()}>
            Xóa
          </Btn>
        </ModalActions>
      </Modal>
      {me.data && <DeleteAccount me={me.data} open={ask === "account"} onClose={() => setAsk(null)} />}
    </SettingsFrame>
  );
}

function DeleteAccount({ me, open, onClose }: { me: Me; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const qc = useQueryClient();
  const stats = useQuery({ queryKey: ["me", "stats"], queryFn: meApi.stats, enabled: open });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const del = useMutation({
    mutationFn: () => authService.deleteAccount({ confirmEmail: email.trim(), password: password || undefined }),
    onSuccess: () => {
      router.push("/");
      clearAuth();
      qc.clear();
      toast("Tài khoản đã được xóa.", "success");
    },
  });
  const s = stats.data;
  const lost = [
    "Xóa ngay tên, email, ảnh, số điện thoại và liên kết Google, Facebook.",
    s ? `Mất chuỗi ${s.streak} ngày, ${s.totalXp.toLocaleString("vi-VN")} XP và ${s.wordsLearned} mục đã học.` : "Mất chuỗi ngày, XP và mọi mục đã học.",
    s && s.plan !== "FREE" ? `Gói ${s.plan === "PLUS" ? "Plus" : "Pro"} dừng, không hoàn phần còn lại.` : "",
  ].filter(Boolean);
  return (
    <Modal open={open} onClose={onClose} title="Xóa tài khoản vĩnh viễn?" width={500}>
      <ul className="flex flex-col gap-2.5 text-base leading-[1.55]">
        {lost.map((x) => (
          <li key={x} className="flex items-center items-start gap-2.5">
            <X size={20} className="text-bad flex-none mt-0.5" aria-hidden />
            {x}
          </li>
        ))}
      </ul>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          del.mutate();
        }}
      >
        <Field label={`Gõ lại email ${me.email} để xác nhận`} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Mật khẩu hiện tại"
          type="password"
          autoComplete="current-password"
          hint="Bỏ trống nếu bạn chỉ đăng nhập bằng Google hoặc Facebook"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={del.isError ? errorMessage(del.error, "Chưa xóa được tài khoản.") : null}
        />
        <ModalActions>
          <Btn kind="sec" onClick={onClose}>
            Giữ tài khoản
          </Btn>
          <Btn kind="bad" type="submit" loading={del.isPending} disabled={email.trim().toLowerCase() !== me.email.toLowerCase()}>
            Xóa vĩnh viễn
          </Btn>
        </ModalActions>
      </form>
    </Modal>
  );
}

const ago = (t: string) => {
  const m = Math.max(1, Math.round((Date.now() - +new Date(t)) / 60_000));
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.round(m / 60)} giờ trước`;
  return `${Math.round(m / 1440)} ngày trước`;
};

function Password({ me }: { me: Me }) {
  const toast = useToastStore((s) => s.addToast);
  const [v, setV] = useState({ cur: "", next: "", again: "" });
  const [err, setErr] = useState<Partial<typeof v>>({});
  const save = useMutation({
    mutationFn: () => authService.updatePassword({ currentPassword: v.cur, newPassword: v.next }),
    onSuccess: () => {
      setV({ cur: "", next: "", again: "" });
      toast("Đã đổi mật khẩu.", "success");
    },
    onError: (e) => setErr({ cur: errorMessage(e, "Chưa đổi được mật khẩu.") }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof err = {};
    if (!v.cur) bad.cur = "Nhập mật khẩu hiện tại.";
    if (v.next.length < 8 || !/\d/.test(v.next) || !/\p{L}/u.test(v.next)) bad.next = "Từ 8 ký tự, có chữ và số.";
    else if (v.next === v.cur) bad.next = "Mật khẩu mới cần khác mật khẩu cũ.";
    if (v.again !== v.next) bad.again = "Hai lần nhập chưa giống nhau.";
    setErr(bad);
    if (!Object.keys(bad).length) save.mutate();
  };
  if (me.hasPassword === false)
    return (
      <Card className="flex flex-col gap-2.5">
        <H2>Mật khẩu</H2>
        <P>Bạn đang đăng nhập bằng tài khoản liên kết nên chưa có mật khẩu. Muốn đặt mật khẩu, dùng mục Quên mật khẩu với email {me.email}.</P>
        <Btn kind="sec" size={44} href="/forgot-password" className="self-start">
          Đặt mật khẩu
        </Btn>
      </Card>
    );
  const f = (k: keyof typeof v) => ({
    type: "password",
    value: v[k],
    error: err[k],
    onChange: (e: { target: { value: string } }) => {
      setV({ ...v, [k]: e.target.value });
      setErr({ ...err, [k]: undefined });
    },
  });
  return (
    <Card>
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <H2>Đổi mật khẩu</H2>
        <Field label="Mật khẩu hiện tại" autoComplete="current-password" {...f("cur")} />
        <Field label="Mật khẩu mới" autoComplete="new-password" hint="Từ 8 ký tự, có chữ và số" {...f("next")} />
        <Field label="Nhập lại mật khẩu mới" autoComplete="new-password" {...f("again")} />
        <div className="flex items-center flex-wrap gap-2.5">
          <Btn type="submit" loading={save.isPending}>
            Lưu mật khẩu
          </Btn>
          <Btn kind="txt" href="/forgot-password">
            Quên mật khẩu
          </Btn>
        </div>
      </form>
    </Card>
  );
}

function Security() {
  const me = useMe();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const ids = useQuery({ queryKey: ["identities"], queryFn: accountApi.identities, retry: false });
  const [all, setAll] = useState(false);
  const ses = useQuery({ queryKey: ["sessions"], queryFn: accountApi.sessions, retry: false });
  const unlink = useMutation({
    mutationFn: accountApi.unlink,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["identities"] });
      toast("Đã gỡ liên kết.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa gỡ được."), "error"),
  });
  const end = useMutation({
    mutationFn: accountApi.endSession,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sessions"] });
      toast("Đã đăng xuất thiết bị đó.", "success");
    },
    onError: (e) => toast(errorMessage(e, "Chưa đăng xuất được thiết bị."), "error"),
  });
  if (me.isError)
    return (
      <SettingsFrame at="security" title="Bảo mật">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </SettingsFrame>
    );
  const only = me.data?.hasPassword === false && (ids.data?.length ?? 0) < 2;
  const social = (id: "google" | "facebook", name: string, icon: typeof Globe) => {
    const linked = ids.data?.find((x) => x.provider === id);
    if (!linked && id === "facebook" && process.env.NEXT_PUBLIC_LOGIN_FACEBOOK !== "true") return null;
    return (
      <ListRow
        icon={icon}
        tone={linked ? "ok" : "violet"}
        title={name}
        desc={linked ? linked.email || "Đã liên kết" : "Chưa liên kết"}
        right={
          linked ? (
            <Btn kind="sec" size={44} disabled={only} title={only ? "Đặt mật khẩu trước khi gỡ" : undefined} loading={unlink.isPending && unlink.variables === id} onClick={() => unlink.mutate(id)}>
              Gỡ
            </Btn>
          ) : (
            <Btn
              kind="sec"
              size={44}
              onClick={() => {
                sessionStorage.setItem(REDIRECT_KEY, "/profile?tab=security");
                window.location.href = getSocialAuthUrl(id);
              }}
            >
              Liên kết
            </Btn>
          )
        }
      />
    );
  };
  return (
    <SettingsFrame at="security" title="Bảo mật">
      {me.data ? <Password me={me.data} /> : <Skeleton className="h-80" />}
      <Card className="flex flex-col gap-1">
        <H2>Đăng nhập bằng</H2>
        <ListRow icon={Mail} title="Email" desc={me.data?.email} right={me.data?.emailVerifiedAt ? <Chip tone="ok">Đã xác thực</Chip> : undefined} />
        {ids.data && (
          <>
            {social("google", "Google", Globe)}
            {social("facebook", "Facebook", UserRound)}
          </>
        )}
        {ids.isError && <p className="text-sm text-ink-3 pt-3 leading-[1.5]">{isNotReady(ids.error) ? "Danh sách tài khoản liên kết sẽ hiện ở đây khi máy chủ được cập nhật." : errorMessage(ids.error)}</p>}
        {!!ids.data?.length || (ids.data && <p className="text-sm text-ink-3 pt-2.5 leading-[1.5]">Liên kết được khi tài khoản Google dùng cùng email {me.data?.email}.</p>)}
      </Card>
      <Card className="flex flex-col gap-1">
        <H2>Thiết bị đang đăng nhập</H2>
        {ses.isPending ? (
          <Skeleton className="h-16" />
        ) : ses.isError ? (
          <p className="text-[15px] text-ink-2 leading-[1.5]">
            {isNotReady(ses.error) ? "Danh sách thiết bị sẽ hiện ở đây khi máy chủ được cập nhật. Muốn đăng xuất mọi nơi, bạn đổi mật khẩu." : errorMessage(ses.error)}
          </p>
        ) : (
          ses.data.slice(0, all ? undefined : 6).map((x) => (
            <ListRow
              key={x.id}
              icon={/android|ios|iphone|ipad/i.test(`${x.os} ${x.device}`) ? Smartphone : Laptop}
              title={[x.browser, x.os].filter(Boolean).join(" trên ") || x.device || "Thiết bị khác"}
              desc={x.isCurrent ? "Đang dùng" : ago(x.lastActiveAt)}
              right={
                x.isCurrent ? (
                  <Chip>Máy này</Chip>
                ) : (
                  <Btn kind="sec" size={44} loading={end.isPending && end.variables === x.id} onClick={() => end.mutate(x.id)}>
                    Đăng xuất
                  </Btn>
                )
              }
            />
          ))
        )}
        {(ses.data?.length ?? 0) > 6 && !all && (
          <Btn kind="txt" size={44} className="self-start" onClick={() => setAll(true)}>
            Xem đủ {ses.data?.length} thiết bị
          </Btn>
        )}
      </Card>
      <p className="text-sm text-ink-3 leading-[1.5]">
        Thấy đăng nhập lạ? Đổi mật khẩu rồi{" "}
        <Link href="/support/new?subject=Đăng nhập lạ" className="text-brand font-semibold">
          báo cho chúng tôi
        </Link>
        .
      </p>
    </SettingsFrame>
  );
}

export function SettingsTabs({ tab }: { tab: SettingsTab }) {
  if (tab === "learning") return <Learning />;
  if (tab === "privacy") return <Privacy />;
  if (tab === "security") return <Security />;
  if (tab === "subscription") return <Subscription />;
  return <Info />;
}
