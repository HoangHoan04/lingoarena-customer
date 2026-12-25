"use client";

import { Btn, Card, Empty, ErrorState, GuestGate, H1, H2, IconBtn, KV, Loading, Logo, Notice, P, RouteLine, Skeleton, errorMessage } from "@/components/kit";
import { dmy, orderName } from "@/components/profile2/Subscription";
import { useAppConfig } from "@/hooks/useLearn";
import { useRouter } from "@/i18n/routing";
import { billingApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { Order } from "@/types/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CircleAlert, CircleX, Copy, Hourglass, Info, LockKeyhole, Receipt, Timer } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { vnd } from "./plans";

const two = (n: number) => String(n).padStart(2, "0");
const support = (o: Order) => `/support/new?category=PAYMENT&order=${o.id}&ref=${o.code}&subject=${encodeURIComponent("Đã chuyển khoản mà gói chưa mở")}`;

function useLeft(until: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.floor((+new Date(until) - now) / 1000));
}

function Shell({ step, children }: { step: number; children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-dvh bg-ground text-ink">
      <header className="flex items-center gap-3.5 px-3 sm:px-7 h-16 sm:h-18 bg-surface border-b border-line-2">
        <IconBtn icon={ArrowLeft} label="Quay lại các gói" href="/plans" />
        <div className="min-w-0 flex-1">
          <Logo size={28} />
        </div>
        <span className="flex items-center gap-2 text-sm text-ink-2">
          <LockKeyhole size={16} aria-hidden />
          <span className="max-sm:sr-only">Thanh toán an toàn</span>
        </span>
      </header>
      <main className="flex flex-col gap-6 sm:gap-7 p-4 sm:p-8 w-full mx-auto max-w-260">
        <div className="max-w-120 w-full mx-auto">
          <RouteLine total={3} current={step} />
          <div className="flex items-center justify-between pt-2.5 text-sm font-semibold">
            <span>Chọn gói</span>
            <span>Chuyển khoản</span>
            <span>Xong</span>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

const Big = ({ icon: Icon, tone, title, children, actions }: { icon: typeof Check; tone: string; title: string; children: ReactNode; actions: ReactNode }) => (
  <section aria-live="polite" className="flex flex-col items-center text-center gap-5 p-6 sm:p-12 rounded-[28px] bg-surface border border-line-2">
    <span className={cn("flex items-center justify-center size-21 flex-none rounded-full", tone)}>
      <Icon size={40} aria-hidden />
    </span>
    <H1>{title}</H1>
    {children}
    <div className="flex items-center flex-wrap justify-center gap-2.5">{actions}</div>
  </section>
);

function Pay({ o, onClaimed }: { o: Order; onClaimed: () => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const left = useLeft(o.expiresAt);
  const dead = o.status === "EXPIRED" || left === 0;
  const put = (x: Order) => qc.setQueryData(["order", o.id], x);
  const renew = useMutation({ mutationFn: () => billingApi.renewCode(o.id), onSuccess: (x) => (x.id === o.id ? put(x) : router.replace(`/checkout/${x.id}`)), onError: (e) => toast(errorMessage(e, "Chưa tạo được mã mới."), "error") });
  const claim = useMutation({
    mutationFn: () => billingApi.claimPaid(o.id),
    onSuccess: (x) => {
      put(x);
      onClaimed();
    },
    onError: (e) => toast(errorMessage(e, "Chưa ghi nhận được. Bạn thử lại nhé."), "error"),
  });
  const b = o.bank;
  if (!b && dead)
    return (
      <Big
        icon={Timer}
        tone="bg-gold-soft text-gold-deep"
        title="Mã chuyển khoản đã hết hiệu lực"
        actions={
          <>
            <Btn loading={renew.isPending} onClick={() => renew.mutate()}>
              Tạo mã mới
            </Btn>
            <Btn kind="sec" href={support(o)}>
              Đã chuyển rồi, báo hỗ trợ
            </Btn>
          </>
        }
      >
        <P className="text-base max-w-120">
          {orderName(o)}, {vnd(o.amount)}. Đừng chuyển vào mã cũ, tạo mã mới để gói mở tự động.
        </P>
      </Big>
    );
  if (!b)
    return (
      <Big
        icon={CircleAlert}
        tone="bg-gold-soft text-gold-deep"
        title="Chưa nhận chuyển khoản lúc này"
        actions={
          <>
            <Btn href="/learn">Về học tiếp</Btn>
            <Btn kind="sec" href={support(o)}>
              Hỏi hỗ trợ
            </Btn>
          </>
        }
      >
        <P className="text-base max-w-120">Tài khoản nhận tiền chưa được cài đặt. Bạn chưa bị trừ khoản nào. Đơn {o.code} vẫn được giữ lại.</P>
      </Big>
    );
  const rows: [string, string, string?][] = [
    ["Ngân hàng", b.bankName],
    ["Số tài khoản", b.accountNumber, b.accountNumber],
    ["Chủ tài khoản", b.accountName],
    ["Số tiền", vnd(o.amount), String(o.amount)],
    ["Nội dung", b.content, b.content],
  ];
  return (
    <>
      <div className="grid lg:grid-cols-2 gap-5 sm:gap-6 items-start">
        <section className="flex flex-col items-center gap-4.5 p-5 sm:p-8 rounded-[24px] bg-surface border border-line-2 text-center">
          <H1 className="text-[26px] sm:text-[26px]">Quét mã để trả tiền</H1>
          <div className="relative rounded-[16px] overflow-hidden bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.qrImageUrl} alt={`Mã VietQR, ${vnd(o.amount)}, nội dung ${b.content}`} width={236} height={236} className={cn("object-contain", dead && "opacity-15 blur-[3px]")} />
            {dead && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Btn loading={renew.isPending} onClick={() => renew.mutate()}>
                  Tạo mã mới
                </Btn>
              </div>
            )}
          </div>
          <span className="text-base">{dead ? "Mã này đã hết hiệu lực, đừng chuyển vào mã cũ" : "Mở app ngân hàng bất kỳ và quét"}</span>
          {!dead && (
            <span role="timer" className="flex items-center gap-2 text-base font-semibold text-amber tabular-nums">
              <Timer size={18} aria-hidden />
              Mã còn hiệu lực {left >= 3600 ? `${Math.floor(left / 3600)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}` : `${Math.floor(left / 60)}:${two(left % 60)}`}
            </span>
          )}
        </section>
        <section className="flex flex-col gap-3 p-5 sm:p-8 rounded-[24px] bg-surface border border-line-2">
          <H2>Hoặc chuyển khoản tay</H2>
          {rows.map(([k, v, copy]) => (
            <div key={k} className="flex items-center justify-between gap-3 py-1.5 border-b border-line-2 min-h-15">
              <span className="flex flex-col gap-0.5">
                <span className="text-sm text-ink-2">{k}</span>
                <b className="text-[17px] break-all">
                  {v}
                </b>
              </span>
              {copy && !dead && <IconBtn icon={Copy} label={`Sao chép ${k.toLowerCase()}`} onClick={() => void navigator.clipboard.writeText(copy).then(() => toast(`Đã chép ${k.toLowerCase()}.`, "success"))} />}
            </div>
          ))}
          <Notice tone="gold" icon={Info}>
            Ghi đúng nội dung {b.content} để gói mở tự động.
          </Notice>
        </section>
      </div>
      <Card className="flex items-center flex-wrap justify-between gap-3.5">
        <div className="flex flex-col gap-1">
          <b className="text-[17px]">
            {orderName(o)}, {vnd(o.amount)}
          </b>
          <span className="text-[15px] text-ink-2">Không tự gia hạn, không lưu thông tin thẻ</span>
        </div>
        <Btn loading={claim.isPending} onClick={() => claim.mutate()}>
          Tôi đã chuyển khoản
        </Btn>
      </Card>
    </>
  );
}

function Body({ id }: { id: string }) {
  const qc = useQueryClient();
  const [waiting, setWaiting] = useState(false);
  const { data: config } = useAppConfig();
  const q = useQuery({
    queryKey: ["order", id],
    queryFn: () => billingApi.order(id),
    // Hỏi lại trạng thái đơn cho tới khi ngân hàng báo về
    refetchInterval: (x) => (["PENDING", "REVIEW"].includes(x.state.data?.status ?? "") ? 5000 : false),
  });
  const o = q.data;
  const paid = o?.status === "PAID";
  useEffect(() => {
    if (!paid) return;
    void qc.invalidateQueries({ queryKey: ["billing"] });
    void qc.invalidateQueries({ queryKey: ["learn"] });
    void qc.invalidateQueries({ queryKey: ["me", "stats"] });
  }, [paid, qc]);
  if (q.isPending)
    return (
      <Shell step={1}>
        <Loading label="Đang mở đơn" />
        <Skeleton className="h-100" />
      </Shell>
    );
  if (q.isError || !o)
    return (
      <Shell step={1}>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </Shell>
    );
  if (paid)
    return (
      <Shell step={3}>
        <Big
          icon={Check}
          tone="bg-ok text-on-brand"
          title={`${o.plan === "PRO" ? "Pro" : "Plus"} đã mở`}
          actions={
            <>
              <Btn href="/learn">Học tiếp</Btn>
              <Btn kind="sec" icon={Receipt} href="/profile?tab=subscription">
                Xem biên nhận
              </Btn>
            </>
          }
        >
          <P className="text-[17px]">{o.validUntil ? `Dùng tới ${dmy(o.validUntil)}. ` : ""}Biên nhận nằm ở trang Gói đăng ký.</P>
        </Big>
      </Shell>
    );
  if (o.status === "CANCELLED" || o.status === "REFUNDED")
    return (
      <Shell step={1}>
        <Empty icon={CircleX} title={o.status === "REFUNDED" ? "Đơn này đã được hoàn tiền" : "Đơn này đã hủy"} action={<Btn href="/plans">Chọn gói lại</Btn>}>
          {o.reason}
        </Empty>
      </Shell>
    );
  // Người học vừa bấm "Tôi đã chuyển khoản" thì chỉ là chờ, không phải có lỗi
  const why = o.reason && !/báo đã chuyển/i.test(o.reason) ? o.reason.replace(/[.\s]*$/, ".") : "";
  if (o.status === "REVIEW" || (waiting && o.status === "PENDING"))
    return (
      <Shell step={1}>
        <Big
          icon={Hourglass}
          tone="bg-gold-soft text-gold-deep"
          title={why ? "Khoản tiền cần kiểm tra" : "Đang chờ ngân hàng xác nhận"}
          actions={
            <>
              <Btn href="/learn">Về học tiếp</Btn>
              <Btn kind="sec" href={support(o)}>
                Chưa thấy sau 10 phút?
              </Btn>
              {o.status === "PENDING" && (
                <Btn kind="txt" onClick={() => setWaiting(false)}>
                  Xem lại mã chuyển khoản
                </Btn>
              )}
            </>
          }
        >
          <P className="text-[17px] max-w-120">{why ? `${why} Bạn không cần chuyển lại, chúng tôi đang xử lý.` : "Bạn đóng trang cũng không sao, có thông báo khi xong."}</P>
          <div className="w-full max-w-120">
            <KV
              rows={[
                ["Mã đơn", o.code],
                ["Gói", orderName(o)],
                ["Số tiền", vnd(o.amount)],
              ]}
            />
          </div>
        </Big>
      </Shell>
    );
  return (
    <Shell step={1}>
      <Pay o={config && !config.billing?.bankConfigured && !o.bank?.accountNumber ? { ...o, bank: undefined } : o} onClaimed={() => setWaiting(true)} />
    </Shell>
  );
}

export function Checkout({ id }: { id: string }) {
  return (
    <GuestGate title="Đăng nhập để thanh toán">
      <Body id={id} />
    </GuestGate>
  );
}
