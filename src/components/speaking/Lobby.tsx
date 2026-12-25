"use client";

import { Av, Btn, Card, Chip, Empty, ErrorState, Field, H2, Modal, P, Pills, Segmented, Select, Skeleton, ToggleRow, Wave, errorMessage, useMounted } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { useKnock } from "@/hooks/useSpeakingRoom";
import { useRouter } from "@/i18n/routing";
import { conversationService } from "@/services/conversation.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { ConversationRecord } from "@/types/conversation";
import { useQuery } from "@tanstack/react-query";
import { CircleX, Hourglass, Mic, Plus, Search, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TOPICS, codeOf, pass, roomName, titleOf, toUser } from "./shared";

const LEVELS = [
  { value: "ALL", label: "Tất cả" },
  { value: "A", label: "A1 đến A2" },
  { value: "B", label: "B1 đến B2" },
  { value: "HSK", label: "Tiếng Trung" },
];
const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;
const hidden = (id: string): ConversationRecord => ({ id, title: "Phòng riêng", isPrivate: true });
const people = (r: ConversationRecord) => (r.participants ?? []).filter((p) => p.user || p.userId);

/** Thử micro trước khi vào, chỉ mở khi người học bấm. */
function MicCheck() {
  const [state, setState] = useState<"off" | "on" | "no">("off");
  const [levels, setLevels] = useState<number[]>([]);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  const start = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      ctx.createMediaStreamSource(st).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const t = setInterval(() => {
        an.getByteFrequencyData(buf);
        const v = buf.reduce((a, b) => a + b, 0) / buf.length / 90;
        setLevels((l) => [...l.slice(-11), Math.min(1, v)]);
      }, 90);
      stop.current = () => {
        clearInterval(t);
        st.getTracks().forEach((x) => x.stop());
        void ctx.close();
      };
      setState("on");
    } catch {
      setState("no");
    }
  };
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-[14px] bg-line-2">
      <Mic size={22} aria-hidden className="flex-none" />
      <span className="text-[15px] min-w-0 flex-1 leading-[1.45]">{state === "on" ? "Micro hoạt động tốt nếu cột sóng nhảy khi bạn nói" : state === "no" ? "Chưa mở được micro. Bạn vẫn vào nghe được." : "Thử micro trước khi vào"}</span>
      {state === "on" ? (
        <div className="w-20 flex items-center">
          <Wave bars={12} tone="ok" h={22} levels={levels} />
        </div>
      ) : (
        <Btn kind="sec" size={40} onClick={() => void start()}>
          Thử
        </Btn>
      )}
    </div>
  );
}

export function SpeakingLobby() {
  const router = useRouter();
  const wanted = useSearchParams().get("room");
  const mounted = useMounted();
  const { isAuthenticated: authed, user } = useAuthStore();
  const toast = useToastStore((s) => s.addToast);
  const [kw, setKw] = useState("");
  const [lv, setLv] = useState("ALL");
  const keyword = useDebounced(kw.trim());
  const q = useQuery({ queryKey: ["rooms", keyword], queryFn: () => conversationService.paginationSpeakingRooms(0, 60, { keyword: keyword || undefined, status: "OPEN" }), refetchInterval: 20_000 });
  const [making, setMaking] = useState(false);
  const [form, setForm] = useState({ title: "", topic: "", level: "A2", max: "4", lock: false, password: "" });
  const [tried, setTried] = useState(false);
  const [enter, setEnter] = useState<ConversationRecord | "code" | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [knock, setKnock] = useState<ConversationRecord | null>(null);
  const opened = useRef(false);

  const go = (r: ConversationRecord, as: string) => {
    roomName.set(as);
    pass.set(r.id, { name: as, title: titleOf(r), topic: r.topic ?? "", code: codeOf(r.id), icebreakers: r.icebreakersJson ?? [] });
    router.push(`/speaking/${r.id}`);
  };
  const k = useKnock(knock?.id ?? null, toUser(user, name), () => knock && go(knock, name.trim()));
  const mine = (r: ConversationRecord) => !!r.hostUserId && r.hostUserId === user?.id;
  const need = () => {
    if (!authed) router.push(`/login?redirect=${encodeURIComponent(wanted ? `/speaking?room=${wanted}` : "/speaking")}`);
    return authed;
  };
  const open = (r: ConversationRecord | "code") => {
    if (!need()) return;
    setErr("");
    setPw("");
    setName(roomName.get(user));
    setEnter(r);
  };
  const rooms = (q.data?.data ?? []).filter((r) => lv === "ALL" || (r.cefrLevel ?? "").toUpperCase().startsWith(lv));

  useEffect(() => {
    if (!wanted || opened.current || !mounted || !q.data) return;
    opened.current = true;
    const r = q.data.data.find((x) => x.id === wanted);
    // Phòng có mật khẩu không nằm trong danh sách chung, nhưng link mời vẫn mở được
    if (r) open(r);
    else if (UUID.test(wanted)) open(hidden(wanted));
    else toast("Link mời này chưa đúng.", "info");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, q.data, mounted]);

  const join = async () => {
    const as = name.trim();
    if (as.length < 2) return setErr("Nhập tên có ít nhất 2 ký tự.");
    let r = enter === "code" ? undefined : enter!;
    if (!r) {
      const link = code.match(UUID)?.[0];
      const c = code.replace(/\W/g, "").toUpperCase();
      r = q.data?.data.find((x) => codeOf(x.id) === c.slice(0, 8)) ?? (link ? hidden(link) : undefined);
      if (!r) return setErr("Không thấy phòng nào có mã này. Phòng có mật khẩu thì dán cả link mời vào đây.");
      if (r.isPrivate && !pw) {
        setErr("");
        return setEnter(r);
      }
    }
    if (mine(r)) return go(r, as);
    setBusy(true);
    try {
      const joined = await conversationService.joinSpeakingRoom(r.id, pw || undefined);
      go({ ...r, ...joined }, as);
    } catch (e) {
      setErr(errorMessage(e, "Chưa vào được phòng."));
      setBusy(false);
    }
  };
  const create = async () => {
    setTried(true);
    if (!form.title.trim() || !form.topic || (form.lock && form.password.length < 4)) return;
    setBusy(true);
    try {
      const r = await conversationService.createSpeakingRoom({
        title: form.title.trim(),
        topic: form.topic,
        cefrLevel: form.level,
        maxParticipants: Number(form.max),
        isPrivate: form.lock,
        password: form.lock ? form.password : undefined,
        icebreakersJson: TOPICS[form.topic],
      });
      go(r, roomName.get(user) || "Chủ phòng");
    } catch (e) {
      toast(errorMessage(e, "Chưa tạo được phòng."), "error");
      setBusy(false);
    }
  };
  const target = enter && enter !== "code" ? enter : null;
  return (
    <>
      <PageHead
        back="/practice"
        title="Phòng nói"
        desc="Nói trực tiếp cùng tối đa 6 người học."
        actions={
          <>
            <Btn kind="sec" onClick={() => open("code")}>
              Nhập mã phòng
            </Btn>
            <Btn icon={Plus} onClick={() => need() && setMaking(true)}>
              Tạo phòng
            </Btn>
          </>
        }
      />
      <div className="flex flex-col lg:flex lg:flex-row lg:items-center gap-3">
        <Field label="Tìm kiếm" hideLabel icon={Search} placeholder="Tìm phòng" value={kw} onChange={(e) => setKw(e.target.value)} wrapClassName="lg:flex-1" />
        <Pills label="Trình độ" value={lv} onChange={setLv} items={LEVELS} />
      </div>
      {q.isPending ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4.5" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-[20px]" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !rooms.length ? (
        <Empty icon={Users} title="Chưa có phòng nào đang mở" action={<Btn icon={Plus} onClick={() => need() && setMaking(true)}>Tạo phòng đầu tiên</Btn>}>
          Mở một phòng rồi gửi link cho bạn bè.
        </Empty>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4.5">
          {rooms.map((r) => {
            const ps = people(r);
            const max = r.maxParticipants ?? 6;
            const full = ps.length >= max && !mine(r);
            return (
              <Card key={r.id} className="flex flex-col gap-3">
                <div className="flex items-center justify-between items-start gap-2">
                  <h2 className="font-heading tracking-[-0.01em] text-balance text-[19px] font-bold">{titleOf(r)}</h2>
                  {r.cefrLevel && <Chip tone="mute">{r.cefrLevel}</Chip>}
                </div>
                <P>{[r.topic, r.isPrivate ? "cần mật khẩu hoặc chủ phòng duyệt" : "mở cho mọi người"].filter(Boolean).join(", ")}</P>
                <div className="flex items-center pt-1.5">
                  {ps.slice(0, 5).map((p, i) => (
                    <span key={p.id} className="rounded-full bd2 border-2 border-surface" style={{ marginLeft: i ? -10 : 0 }}>
                      <Av name={p.user?.fullName || p.user?.displayName || "Học viên"} src={p.user?.avatarUrl} size={38} />
                    </span>
                  ))}
                  <span className="text-sm text-ink-2 pl-2.5">
                    {ps.length}/{max}
                  </span>
                </div>
                <Btn kind="sec" size={44} disabled={full} onClick={() => open(r)}>
                  {full ? "Đã đủ người" : r.isPrivate && !mine(r) ? "Xin vào" : "Vào phòng"}
                </Btn>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={making} onClose={() => setMaking(false)} title="Tạo phòng nói">
        <Field label="Tên phòng" required maxLength={80} placeholder="Cà phê sáng" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={tried && !form.title.trim() ? "Đặt tên cho phòng." : undefined} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-3.5">
          <Select label="Chủ đề" required placeholder="Chọn chủ đề" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value, level: e.target.value === "Tiếng Trung" ? "HSK 1" : form.level.startsWith("HSK") ? "A2" : form.level })} options={Object.keys(TOPICS).map((t) => ({ value: t, label: t }))} error={tried && !form.topic ? "Chọn một chủ đề." : undefined} />
          <Select label="Trình độ" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} options={(form.topic === "Tiếng Trung" ? ["HSK 1", "HSK 2", "HSK 3"] : ["A1", "A2", "B1", "B2", "C1"]).map((v) => ({ value: v, label: v }))} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Số người tối đa</span>
          <Segmented label="Số người tối đa" value={form.max} onChange={(v) => setForm({ ...form, max: v })} items={["2", "4", "6"].map((v) => ({ value: v, label: v }))} />
        </div>
        <ToggleRow title="Đặt mật khẩu" desc="Người không có mật khẩu phải xin bạn duyệt." checked={form.lock} onChange={(v) => setForm({ ...form, lock: v })} />
        {form.lock && <Field label="Mật khẩu phòng" value={form.password} maxLength={32} autoComplete="off" onChange={(e) => setForm({ ...form, password: e.target.value })} error={tried && form.password.length < 4 ? "Ít nhất 4 ký tự." : undefined} />}
        <Btn block loading={busy} onClick={() => void create()}>
          Tạo và vào phòng
        </Btn>
      </Modal>

      <Modal open={!!enter && !knock} onClose={() => { setEnter(null); setBusy(false); }} title={target ? `Vào “${titleOf(target)}”` : "Vào phòng"} width={460}>
        {enter === "code" && <Field label="Mã phòng hoặc link mời" value={code} placeholder="Ví dụ: 4F1A09C2" autoCapitalize="characters" autoComplete="off" onChange={(e) => setCode(e.target.value)} />}
        <Field label="Tên hiển thị trong phòng" value={name} maxLength={40} hint="Người khác thấy tên này, không thấy email." onChange={(e) => setName(e.target.value)} />
        {target?.isPrivate && !mine(target) && <Field label="Mật khẩu phòng" value={pw} autoComplete="off" onChange={(e) => setPw(e.target.value)} />}
        <MicCheck />
        {err && (
          <p role="alert" className="text-[15px] font-semibold text-bad">
            {err}
          </p>
        )}
        <Btn block loading={busy} disabled={!!target?.isPrivate && !mine(target) && !pw} onClick={() => void join()}>
          Vào phòng
        </Btn>
        {target?.isPrivate && !mine(target) && (
          <Btn kind="txt" block disabled={name.trim().length < 2} onClick={() => setKnock(target)}>
            Không có mật khẩu, xin chủ phòng duyệt
          </Btn>
        )}
      </Modal>

      <Modal open={!!knock} onClose={() => setKnock(null)} title="Xin vào phòng" hideTitle width={420}>
        <div className="flex flex-col items-center text-center gap-4 py-2.5" role="status">
          <span className={k.state === "rejected" ? "flex items-center justify-center size-18 flex-none rounded-full bg-bad-soft text-bad" : "flex items-center justify-center size-18 flex-none rounded-full bg-gold-soft text-gold-deep"}>{k.state === "rejected" ? <CircleX size={32} aria-hidden /> : <Hourglass size={32} aria-hidden />}</span>
          <H2>{k.state === "connecting" ? "Đang kết nối" : k.state === "rejected" ? "Chưa vào được phòng" : k.state === "approved" ? "Đã được duyệt" : "Đang chờ chủ phòng duyệt"}</H2>
          <P className="text-base">{k.state === "rejected" ? k.reason || "Chủ phòng chưa đồng ý lần này." : knock && `${titleOf(knock)}. Bạn vào với tên “${name.trim()}”.`}</P>
        </div>
        {k.state === "rejected" ? (
          <Btn
            block
            onClick={() => {
              setKnock(null);
              setEnter(null);
            }}
          >
            Tìm phòng khác
          </Btn>
        ) : (
          <Btn kind="sec" block onClick={() => setKnock(null)}>
            Hủy yêu cầu
          </Btn>
        )}
      </Modal>
    </>
  );
}
