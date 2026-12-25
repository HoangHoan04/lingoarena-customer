"use client";

import { Bar, Btn, Card, Chip, ErrorState, H2, KV, Modal, P, Skeleton, Table, errorMessage } from "@/components/kit";
import { PLAN_NAME, vnd } from "@/components/billing/plans";
import { useRouter } from "@/i18n/routing";
import { billingApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { Order, UsageMetric } from "@/types/v2";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SettingsFrame } from "./Frame";

const USE: Record<UsageMetric, [string, string]> = {
  aiExplain: ["Hỏi AI hôm nay", "lần"],
  aiMessages: ["Hội thoại AI hôm nay", "tin"],
  pronunciation: ["Chấm phát âm hôm nay", "câu"],
  exams: ["Đề thi thử tháng này", "đề"],
};
export const ORDER_STATE: Record<Order["status"], [string, "ok" | "mute" | "gold" | "bad"]> = {
  PENDING: ["Chờ chuyển khoản", "gold"],
  REVIEW: ["Đang kiểm tra", "gold"],
  PAID: ["Đã trả", "ok"],
  EXPIRED: ["Hết hạn mã", "mute"],
  REFUNDED: ["Đã hoàn tiền", "mute"],
  CANCELLED: ["Đã hủy", "mute"],
};
export const dmy = (t?: string) => (t ? new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
export const orderName = (o: Order) => `${PLAN_NAME[o.plan]} ${o.months} tháng`;

export function Subscription() {
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const me = useQuery({ queryKey: ["billing", "me"], queryFn: billingApi.me });
  const orders = useQuery({ queryKey: ["billing", "orders"], queryFn: billingApi.orders });
  const [bill, setBill] = useState<Order | null>(null);
  const renew = useMutation({
    mutationFn: () => billingApi.createOrder(me.data!.plan as "PLUS" | "PRO", me.data!.periodMonths === 12 ? 12 : 1),
    onSuccess: (o) => router.push(`/checkout/${o.id}`),
    onError: (e) => toast(errorMessage(e, "Chưa tạo được đơn."), "error"),
  });
  const s = me.data;
  return (
    <SettingsFrame at="subscription" title="Gói đăng ký">
      {me.isError ? (
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      ) : !s ? (
        <Skeleton className="h-60" />
      ) : (
        <>
          <Card className="flex items-center flex-wrap justify-between gap-3.5">
            <div className="flex flex-col gap-1.5 items-start">
              <Chip tone="ok">Đang dùng</Chip>
              <H2 className="text-[26px]">
                {PLAN_NAME[s.plan]}
                {s.periodMonths ? `, ${s.periodMonths} tháng` : ""}
              </H2>
              <P className="text-base">
                {s.validUntil ? `Dùng tới ${dmy(s.validUntil)}${s.daysLeft != null ? `, còn ${s.daysLeft} ngày` : ""}.` : "Bài học và ôn tập không giới hạn. Gói trả phí mở thêm phần AI và đề thi."}
              </P>
            </div>
            <div className="flex items-center flex-wrap gap-2.5">
              <Btn kind={s.plan === "FREE" ? "pri" : "sec"} href="/plans">
                {s.plan === "FREE" ? "Xem các gói" : "Đổi gói"}
              </Btn>
              {s.plan !== "FREE" && (
                <Btn loading={renew.isPending} onClick={() => renew.mutate()}>
                  Gia hạn
                </Btn>
              )}
            </div>
          </Card>
          <Card>
            <H2>Đã dùng</H2>
            <div className="flex flex-col gap-4 pt-3.5">
              {s.usage.map((u) => (
                <div key={u.metric} className="flex flex-col gap-2">
                  <span className="flex items-center justify-between text-[15px] gap-2">
                    <b className="font-semibold">{USE[u.metric]?.[0] ?? u.metric}</b>
                    <span className="tabular-nums">{u.limit == null ? `${u.used} ${USE[u.metric]?.[1]}, không giới hạn` : `${u.used} trên ${u.limit} ${USE[u.metric]?.[1]}`}</span>
                  </span>
                  {u.limit != null && <Bar value={u.limit ? (u.used / u.limit) * 100 : 100} tone={u.used >= u.limit ? "amber" : "brand"} h={10} label={USE[u.metric]?.[0]} />}
                </div>
              ))}
            </div>
            <p className="text-sm text-ink-3 pt-3.5">Lượt trong ngày làm mới lúc 0 giờ, lượt trong tháng làm mới vào ngày 1.</p>
          </Card>
        </>
      )}
      <Card className="flex flex-col gap-2">
        <H2>Lịch sử thanh toán</H2>
        {orders.isError ? (
          <ErrorState error={orders.error} onRetry={() => void orders.refetch()} />
        ) : !orders.data ? (
          <Skeleton className="h-30" />
        ) : orders.data.length === 0 ? (
          <P>Chưa có khoản thanh toán nào.</P>
        ) : (
          <Table
            caption="Lịch sử thanh toán"
            minWidth={560}
            columns={[{ label: "Ngày", width: 20 }, { label: "Gói", width: 24 }, { label: "Số tiền", width: 18, align: "right" }, { label: "Trạng thái", width: 22 }, { label: "", width: 16, align: "right" }]}
            rows={orders.data.map((o) => [
              dmy(o.createdAt),
              orderName(o),
              vnd(o.amount),
              <Chip key="s" tone={ORDER_STATE[o.status][1]}>
                {ORDER_STATE[o.status][0]}
              </Chip>,
              o.status === "PAID" ? (
                <Btn key="b" kind="txt" size={44} onClick={() => setBill(o)}>
                  Biên nhận
                </Btn>
              ) : ["PENDING", "REVIEW", "EXPIRED"].includes(o.status) ? (
                <Btn key="b" kind="txt" size={44} href={`/checkout/${o.id}`}>
                  Mở đơn
                </Btn>
              ) : (
                ""
              ),
            ])}
          />
        )}
      </Card>
      <Modal open={!!bill} onClose={() => setBill(null)} title="Biên nhận" width={440}>
        {bill && (
          <>
            <KV
              rows={[
                ["Mã đơn", bill.code],
                ["Gói", orderName(bill)],
                ["Số tiền", vnd(bill.amount)],
                ["Trả lúc", bill.paidAt ? new Date(bill.paidAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : ""],
                ["Dùng tới", dmy(bill.validUntil)],
                ["Hình thức", "Chuyển khoản ngân hàng"],
              ]}
            />
            <Btn kind="sec" block onClick={() => window.print()}>
              In biên nhận
            </Btn>
          </>
        )}
      </Modal>
    </SettingsFrame>
  );
}
