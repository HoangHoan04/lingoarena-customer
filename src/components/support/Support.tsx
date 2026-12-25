"use client";

import { Area, Av, Btn, Card, Chip, Empty, ErrorState, Field, GuestGate, H2, IconBtn, ListRow, Modal, P, Select, Skeleton, SkeletonList, errorMessage, isNotReady, type Tone } from "@/components/kit";
import { dayTime } from "@/components/classes/data";
import { SettingsFrame } from "@/components/profile2/Frame";
import { Link, useRouter } from "@/i18n/routing";
import { SUPPORT_EMAIL } from "@/lib/site";
import { ticketApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Ticket, TicketFile, TicketStatus } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Paperclip, Search, Ticket as TicketIcon, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

export const CATEGORY: Record<string, string> = { PAYMENT: "Thanh toán", ACCOUNT: "Tài khoản", CONTENT_ERROR: "Nội dung sai", GRADING: "Chấm bài", TECHNICAL: "Lỗi kỹ thuật", OTHER: "Việc khác" };
const STATE: Record<TicketStatus, [string, Tone]> = {
  OPEN: ["Đã gửi", "gold"],
  IN_PROGRESS: ["Đang xử lý", "gold"],
  WAITING_CUSTOMER: ["Đã trả lời", "ok"],
  RESOLVED: ["Đã giải quyết", "ok"],
  CLOSED: ["Đã đóng", "mute"],
};

/** Câu trả lời ngắn cho việc hay gặp, mỗi câu dẫn tới đúng trang để làm. */
const FAQ: { q: string; a: string; href: string; go: string; k: string }[] = [
  { q: "Vì sao thẻ ôn quay lại?", a: "Mỗi thẻ có lịch riêng. Nhớ tốt thì lần sau cách xa hơn, quên thì thẻ quay lại sớm. Ôn đúng ngày đến hạn là lúc nhớ lâu nhất.", href: "/review", go: "Mở Ôn tập", k: "srs lịch ôn flashcard" },
  { q: "Chuyển khoản rồi mà gói chưa mở", a: "Hệ thống khớp tiền theo nội dung chuyển khoản. Mở lại đơn và bấm “Tôi đã chuyển khoản”. Nếu nội dung bị thiếu, gửi yêu cầu kèm ảnh chụp để chúng tôi mở tay.", href: "/profile?tab=subscription", go: "Mở lịch sử thanh toán", k: "thanh toán plus pro tiền hoàn tiền" },
  { q: "Chuỗi ngày tính thế nào?", a: "Mỗi ngày học đạt mức XP tối thiểu là giữ chuỗi. Lỡ một ngày thì hệ thống dùng Giữ chuỗi nếu bạn có.", href: "/streak", go: "Xem chuỗi ngày", k: "streak mất chuỗi" },
  { q: "Xóa bản ghi giọng nói", a: "Vào Quyền riêng tư, mục Giọng nói, bấm Xóa mọi bản ghi. Điểm và góp ý vẫn giữ.", href: "/profile?tab=privacy", go: "Mở Quyền riêng tư", k: "ghi âm voice" },
  { q: "Đổi email đăng nhập", a: "Email cần xác thực lại nên chúng tôi đổi giúp. Gửi yêu cầu từ tài khoản hiện tại và ghi email mới.", href: "/support/new?category=ACCOUNT&subject=Đổi email", go: "Gửi yêu cầu", k: "tài khoản" },
  { q: "Quên mật khẩu", a: "Nhập email để nhận mã 6 số rồi đặt mật khẩu mới.", href: "/forgot-password", go: "Đặt lại mật khẩu", k: "đăng nhập" },
  { q: "Thấy câu hoặc đáp án sai", a: "Trong bài học, bấm Báo lỗi ngay dưới câu đó. Với đề thi, gửi yêu cầu và ghi số câu.", href: "/support/new?category=CONTENT_ERROR", go: "Gửi yêu cầu", k: "báo lỗi nội dung" },
  { q: "Không nghe được hoặc không ghi âm được", a: "Kiểm tra trình duyệt đã cho phép micro và âm thanh chưa tắt. Trên iPhone, gạt nút im lặng ở cạnh máy.", href: "/support/new?category=TECHNICAL", go: "Vẫn chưa được", k: "micro loa âm thanh" },
];
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

function Faq() {
  const [q, setQ] = useState("");
  const t = plain(q.trim());
  const rows = FAQ.filter((f) => !t || t.split(/\s+/).every((w) => plain(`${f.q} ${f.a} ${f.k}`).includes(w)));
  return (
    <Card className="flex flex-col gap-1.5">
      <Field label="Bạn cần giúp gì?" icon={Search} placeholder="Ví dụ: đổi email, hoàn tiền" value={q} onChange={(e) => setQ(e.target.value)} />
      <div>
        {rows.map((f) => (
          <details key={f.q} className="group border-b border-line-2 last:border-0">
            <summary className="flex items-center justify-between gap-2.5 min-h-14 text-base font-medium cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown size={18} className="text-ink-3 flex-none transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="flex flex-col gap-2 pb-4 text-[15px] text-ink-2 leading-[1.6]">
              <p>{f.a}</p>
              <Link href={f.href} className="text-brand font-semibold">
                {f.go}
              </Link>
            </div>
          </details>
        ))}
        {!rows.length && <p className="text-[15px] text-ink-2 pt-3">Chưa có câu trả lời sẵn. Bạn gửi yêu cầu, chúng tôi sẽ trả lời qua thông báo và email.</p>}
      </div>
    </Card>
  );
}

function Tickets() {
  const q = useQuery({ queryKey: ["tickets"], queryFn: ticketApi.list });
  return (
    <Card className="flex flex-col gap-1">
      <div className="flex items-center justify-between flex-wrap gap-2.5">
        <H2>Yêu cầu của bạn</H2>
        <Btn size={44} href="/support/new">
          Gửi yêu cầu mới
        </Btn>
      </div>
      {q.isPending ? (
        <SkeletonList rows={2} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.data.length ? (
        q.data.data.map((t) => (
          <ListRow
            key={t.id}
            icon={TicketIcon}
            title={t.subject}
            desc={`${t.ticketNumber}, ${dayTime(t.lastMessageAt ?? t.createdAt)}`}
            href={`/support/${t.id}`}
            right={<Chip tone={STATE[t.status]?.[1]}>{STATE[t.status]?.[0] ?? t.status}</Chip>}
          />
        ))
      ) : (
        <P className="pt-2">Bạn chưa gửi yêu cầu nào.</P>
      )}
    </Card>
  );
}

export function Support() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  return (
    <SettingsFrame at="support" title="Trợ giúp">
      <Faq />
      {authed ? (
        <Tickets />
      ) : (
        <Card className="flex flex-col gap-2.5">
          <H2>Chưa đăng nhập được?</H2>
          <P>Viết cho chúng tôi từ email bạn dùng để đăng ký.</P>
          <Btn kind="sec" size={44} href={`mailto:${SUPPORT_EMAIL}`} external className="self-start">
            {SUPPORT_EMAIL}
          </Btn>
        </Card>
      )}
    </SettingsFrame>
  );
}

function Files({ files, setFiles }: { files: TicketFile[]; setFiles: (f: TicketFile[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("Chọn ảnh chụp màn hình.");
    if (f.size > 5 * 1024 * 1024) return setErr("Ảnh tối đa 5 MB.");
    setErr("");
    setBusy(true);
    try {
      setFiles([...files, await ticketApi.upload(f)]);
    } catch (e) {
      setErr(isNotReady(e) ? "Chưa gửi kèm ảnh được lúc này. Bạn cứ gửi yêu cầu, chúng tôi sẽ hỏi thêm nếu cần." : errorMessage(e, "Chưa tải được ảnh."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2">
      {files.map((f) => (
        <span key={f.id} className="flex items-center gap-2 pl-3.5 rounded-[12px] bg-ground text-sm">
          <span className="min-w-0 flex-1 truncate">{f.name}</span>
          <IconBtn icon={X} label={`Bỏ ${f.name}`} onClick={() => setFiles(files.filter((x) => x.id !== f.id))} />
        </span>
      ))}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (void pick(e.target.files?.[0]), (e.target.value = ""))} />
      {files.length < 5 && (
        <Btn kind="sec" block icon={Paperclip} loading={busy} onClick={() => input.current?.click()}>
          Đính kèm ảnh chụp
        </Btn>
      )}
      {err && (
        <p role="alert" className="text-sm text-bad leading-[1.5]">
          {err}
        </p>
      )}
    </div>
  );
}

function NewForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const ref = sp.get("ref") ?? "";
  const order = sp.get("order") ?? "";
  const cat = sp.get("category") ?? "";
  const [v, setV] = useState({ category: CATEGORY[cat] ? cat : order ? "PAYMENT" : "", subject: sp.get("subject") ?? "", message: "" });
  const [files, setFiles] = useState<TicketFile[]>([]);
  const [err, setErr] = useState<Partial<typeof v>>({});
  const [from] = useState(() => (typeof document === "undefined" ? "" : document.referrer.startsWith(location.origin) ? document.referrer.slice(location.origin.length) : ""));
  const note = [ref && `Mã liên quan: ${ref}`, from && `Trang: ${from}`].filter(Boolean);
  const send = useMutation({
    mutationFn: () =>
      ticketApi.create({
        category: v.category,
        subject: v.subject.trim(),
        message: [v.message.trim(), ...note, `Trình duyệt: ${navigator.userAgent}`].join("\n"),
        ...(files.length ? { mediaAssetIds: files.map((f) => f.id) } : {}),
        ...(/^[0-9a-f-]{36}$/i.test(order) ? { relatedOrderId: order } : {}),
      }),
    onSuccess: (t) => {
      void qc.invalidateQueries({ queryKey: ["tickets"] });
      toast("Đã gửi yêu cầu.", "success");
      router.replace(t?.id ? `/support/${t.id}` : "/support");
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được yêu cầu."), "error"),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof err = {};
    if (!v.category) bad.category = "Chọn một mục.";
    if (v.subject.trim().length < 3) bad.subject = "Viết tiêu đề ngắn.";
    if (v.message.trim().length < 10) bad.message = "Kể thêm một chút, từ 10 ký tự.";
    setErr(bad);
    if (!Object.keys(bad).length) send.mutate();
  };
  const put = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV({ ...v, [k]: e.target.value });
    setErr({ ...err, [k]: undefined });
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Select label="Về việc gì" required placeholder="Chọn một mục" value={v.category} onChange={put("category")} error={err.category} options={Object.entries(CATEGORY).map(([value, label]) => ({ value, label }))} />
      <Field label="Tiêu đề" required maxLength={255} value={v.subject} onChange={put("subject")} error={err.subject} />
      <Area label="Kể rõ hơn" required rows={5} value={v.message} onChange={put("message")} error={err.message} />
      <Files files={files} setFiles={setFiles} />
      <p className="text-[13px] text-ink-3 leading-[1.5]">Yêu cầu tự kèm loại trình duyệt{note.length ? `, ${note.map((x) => (x as string).toLowerCase()).join(", ")}` : ""} để tìm lỗi nhanh hơn.</p>
      <Btn type="submit" block loading={send.isPending}>
        Gửi
      </Btn>
    </form>
  );
}

export function SupportNew() {
  const router = useRouter();
  return (
    <>
      <Support />
      <Modal open onClose={() => router.push("/support")} title="Gửi yêu cầu" width={500}>
        <GuestGate title="Đăng nhập để gửi yêu cầu">
          <NewForm />
        </GuestGate>
      </Modal>
    </>
  );
}

function Thread({ t }: { t: Ticket }) {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<TicketFile[]>([]);
  const done = (x: Ticket | undefined) => {
    if (x?.messages) qc.setQueryData(["ticket", t.id], x);
    else void qc.invalidateQueries({ queryKey: ["ticket", t.id] });
    void qc.invalidateQueries({ queryKey: ["tickets"] });
  };
  const reply = useMutation({
    mutationFn: () => ticketApi.reply(t.id, { message: text.trim(), ...(files.length ? { mediaAssetIds: files.map((f) => f.id) } : {}) }),
    onSuccess: (x) => {
      setText("");
      setFiles([]);
      done(x);
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được."), "error"),
  });
  const close = useMutation({
    mutationFn: () => ticketApi.close(t.id),
    onSuccess: (x) => {
      done(x);
      toast("Đã đóng yêu cầu. Cảm ơn bạn.", "success");
    },
    onError: (e) => toast(isNotReady(e) ? "Chưa tự đóng được. Bạn cứ để đó, chúng tôi sẽ đóng khi xong." : errorMessage(e, "Chưa đóng được."), "error"),
  });
  const shut = t.status === "CLOSED";
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center flex-wrap gap-2.5">
        <Chip tone={STATE[t.status]?.[1]}>{STATE[t.status]?.[0]}</Chip>
        <Chip>{CATEGORY[t.category] ?? "Việc khác"}</Chip>
        <Chip>{t.ticketNumber}</Chip>
      </div>
      <div>
        {(t.messages ?? []).map((m) => {
          const mine = m.senderRole === "USER";
          const name = mine ? "Bạn" : "Hỗ trợ LingoArena";
          return (
            <div key={m.id} className="flex items-center items-start gap-3.5 py-3.5 border-b border-line-2 last:border-0">
              <Av name={mine ? user?.displayName || user?.name : "H T"} src={mine ? user?.avatarUrl : undefined} tone={mine ? "violet" : "brand"} size={42} />
              <div className="flex flex-col gap-1.5 min-w-0 flex-1 min-w-0">
                <span className="text-[15px]">
                  <b>{name}</b> <span className="text-ink-2">{dayTime(m.sentAt)}</span>
                </span>
                <p className="text-base leading-[1.6] whitespace-pre-line break-words">
                  {m.content.replace(/\nTrình duyệt: .*$/, "")}
                </p>
                {m.attachments?.map((f) => (
                  <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-semibold text-brand">
                    <Paperclip size={15} aria-hidden />
                    {f.name}
                  </a>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {shut ? (
        <P>
          Yêu cầu đã đóng. Còn vướng thì{" "}
          <Link href={`/support/new?ref=${t.ticketNumber}`} className="text-brand font-semibold">
            gửi yêu cầu mới
          </Link>
          .
        </P>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) reply.mutate();
          }}
        >
          <Area label="Trả lời" rows={3} placeholder="Viết thêm nếu còn vướng" value={text} onChange={(e) => setText(e.target.value)} />
          <Files files={files} setFiles={setFiles} />
          <div className="flex items-center flex-wrap gap-2.5">
            <Btn type="submit" loading={reply.isPending} disabled={!text.trim()}>
              Gửi
            </Btn>
            <Btn kind="sec" loading={close.isPending} onClick={() => close.mutate()}>
              Đã xong, đóng yêu cầu
            </Btn>
          </div>
        </form>
      )}
    </Card>
  );
}

export function SupportTicket({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["ticket", id], queryFn: () => ticketApi.get(id) });
  return (
    <GuestGate title="Đăng nhập để xem yêu cầu">
      <SettingsFrame at="support" title={q.data?.subject ?? "Yêu cầu hỗ trợ"} back="/support">
        {q.isPending ? (
          <Skeleton className="h-80" />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : q.data ? (
          <Thread t={q.data} />
        ) : (
          <Empty icon={TicketIcon} title="Không thấy yêu cầu này" action={<Btn href="/support">Về Trợ giúp</Btn>} />
        )}
      </SettingsFrame>
    </GuestGate>
  );
}
