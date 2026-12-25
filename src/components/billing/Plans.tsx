"use client";

import { Notice } from "@/components/kit";
import { useHome } from "@/hooks/useLearn";
import { useQuery } from "@tanstack/react-query";
import { billingApi } from "@/services/v2";
import { CreditCard } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLAN_NAME } from "./plans";
import { PriceTable } from "./PriceTable";
import { dmy } from "@/components/profile2/Subscription";

export function Plans() {
  const { data: home } = useHome();
  const me = useQuery({ queryKey: ["billing", "me"], queryFn: billingApi.me, enabled: !!home && home.plan !== "FREE" });
  return (
    <>
      {me.data && (
        <Notice tone="brand" icon={CreditCard} title={`Bạn đang dùng ${PLAN_NAME[me.data.plan]}`}>
          {me.data.validUntil && `Dùng tới ${dmy(me.data.validUntil)}. `}
          <Link href="/profile?tab=subscription" className="text-brand font-semibold">
            Xem gói và lịch sử thanh toán
          </Link>
        </Notice>
      )}
      <PriceTable inApp />
    </>
  );
}
