"use client";

import { Btn, Card, errorMessage, H2, P, Segmented, Skeleton, Table } from "@/components/kit";
import { useHome } from "@/hooks/useLearn";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { billingApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Plan } from "@/types/v2";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PLANS, QUOTA_ROWS, vnd } from "./plans";

/** Bảng giá dùng chung cho /pricing (khách) và /plans (trong ứng dụng). */
export function PriceTable({ inApp }: { inApp?: boolean }) {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const authed = useAuthStore((s) => s.isAuthenticated);
  const toast = useToastStore((s) => s.addToast);
  const router = useRouter();
  const { data: home } = useHome();
  const q = useQuery({ queryKey: ["billing", "plans"], queryFn: billingApi.plans, retry: false });
  const plans = q.data?.length ? q.data : DEFAULT_PLANS;
  const current = authed ? (home?.plan ?? "FREE") : null;

  const order = useMutation({
    mutationFn: (code: "PLUS" | "PRO") => billingApi.createOrder(code, period === "year" ? 12 : 1),
    onSuccess: (o) => router.push(`/checkout/${o.id}`),
    onError: (e) => toast(errorMessage(e), "error"),
  });

  const plus = plans.find((p) => p.code === "PLUS");
  const saving =
    plus?.priceMonthly && plus.priceYearly ? Math.round((1 - plus.priceYearly / (plus.priceMonthly * 12)) * 100) : 0;

  const choose = (p: Plan) => {
    if (!authed) {
      router.push(p.code === "FREE" ? "/start/language" : `/login?redirect=${encodeURIComponent("/plans")}`);
      return;
    }
    if (p.code !== "FREE") order.mutate(p.code);
  };

  return (
    <div className="flex flex-col gap-7">
      <div className={cn("flex flex-col gap-3", !inApp && "items-center text-center")}>
        <h1 className={cn("font-heading tracking-[-0.01em] text-balance font-extrabold leading-[1.15]", inApp ? "text-[28px] sm:text-[32px]" : "text-[32px] sm:text-[44px] max-w-200")}>
          Học miễn phí trọn đường học. Trả tiền khi cần AI và luyện thi.
        </h1>
        <P className="text-[17px] max-w-160">
          Không giới hạn số bài, không trừ lượt khi làm sai. Gói trả phí chỉ mở thêm phần có AI chấm và đề thi thử.
        </P>
        <Segmented
          label="Kỳ thanh toán"
          className="max-w-90 mt-2"
          value={period}
          onChange={setPeriod}
          items={[
            { value: "month", label: "Theo tháng" },
            { value: "year", label: saving > 0 ? `Theo năm, giảm ${saving}%` : "Theo năm" },
          ]}
        />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-5 items-stretch">
        {plans.map((p) => {
          const hot = p.code === "PLUS";
          const price = period === "year" ? p.priceYearly : p.priceMonthly;
          const free = p.code === "FREE";
          const mine = current === p.code;
          const locked = !free && (price == null || !p.purchasable);
          return (
            <section
              key={p.code}
              aria-label={`Gói ${p.name}`}
              className={cn("flex flex-col gap-4 p-6 sm:p-7 rounded-[24px]", hot ? "bg-night text-on-night" : "bg-surface border border-line")}
            >
              <h2 className="font-heading tracking-[-0.01em] text-balance text-2xl font-extrabold">{p.name}</h2>
              <div className="flex flex-col gap-0.5">
                {q.isLoading && !free ? (
                  <Skeleton className="h-9 w-40" />
                ) : (
                  <span className="font-heading tracking-[-0.01em] text-balance text-3xl font-extrabold">{free ? "0 đ" : price == null ? "Sắp có giá" : vnd(price)}</span>
                )}
                <span className={cn("text-sm", hot ? "text-night-2" : "text-ink-3")}>
                  {free ? "mãi mãi" : price == null ? "chúng tôi sẽ công bố trước khi mở bán" : period === "year" ? "mỗi năm" : "mỗi tháng"}
                </span>
              </div>
              <p className={cn("text-[15px] leading-[1.6] min-w-0 flex-1 min-h-18", hot ? "text-night-2" : "text-ink-2")}>{p.tagline}</p>
              <Btn
                block
                kind={hot ? "gold" : "sec"}
                disabled={mine || (authed && free) || locked}
                loading={order.isPending && order.variables === p.code}
                onClick={() => choose(p)}
              >
                {mine ? "Gói đang dùng" : free ? "Học ngay" : locked ? "Chưa mở bán" : `Chọn ${p.name}`}
              </Btn>
            </section>
          );
        })}
      </div>
      <Card className="flex flex-col gap-3">
        <H2>So sánh quyền lợi</H2>
        <Table
          caption="So sánh quyền lợi các gói"
          minWidth={680}
          columns={[{ label: "Quyền lợi", width: 34 }, ...plans.map((p) => ({ label: p.name, width: 22 }))]}
          rows={QUOTA_ROWS.map(([label, f]) => [label, ...plans.map(f)])}
        />
      </Card>
      <p className={cn("text-sm leading-[1.6] text-ink-3", !inApp && "text-center")}>
        Thanh toán bằng chuyển khoản VietQR. Gói không tự gia hạn, hết hạn thì quay về bản miễn phí và giữ nguyên tiến độ.
      </p>
    </div>
  );
}
