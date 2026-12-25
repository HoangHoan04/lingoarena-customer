"use client";

import { Btn, Modal, P } from "@/components/kit";
import { billingApi } from "@/services/v2";
import type { UsageMetric } from "@/types/v2";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

const WHAT: Record<UsageMetric, [string, string]> = {
  aiExplain: ["lượt hỏi AI hôm nay", "Lượt mới có lúc 0 giờ."],
  aiMessages: ["tin nhắn với AI hôm nay", "Lượt mới có lúc 0 giờ."],
  pronunciation: ["lượt chấm phát âm hôm nay", "Lượt mới có lúc 0 giờ."],
  exams: ["lượt thi thử tháng này", "Lượt mới có vào ngày 1 tháng sau."],
};

/** Phần chữ khi hết lượt, dùng trong hộp giải thích đang mở sẵn hoặc trong QuotaSheet. */
export function QuotaBody({ metric, onClose, children, later = "Để mai" }: { metric: UsageMetric; onClose: () => void; children?: ReactNode; later?: string }) {
  return (
    <>
      <P className="text-base">{WHAT[metric][1]} Bài học và ôn tập vẫn không giới hạn.</P>
      {children}
      <div className="flex flex-col gap-2 p-4.5 rounded-[18px] bg-gold-soft text-gold-deep">
        <b className="text-[17px]">LingoArena Plus</b>
        <span className="text-[15px] leading-[1.55]">Hỏi AI và chấm phát âm không giới hạn, 4 đề thi mỗi tháng, không quảng cáo.</span>
      </div>
      <Btn block href="/plans">
        Xem gói Plus
      </Btn>
      <Btn block kind="txt" onClick={onClose}>
        {later}
      </Btn>
    </>
  );
}

export function useQuotaTitle(metric: UsageMetric, enabled: boolean) {
  const { data } = useQuery({ queryKey: ["billing", "me"], queryFn: billingApi.me, enabled, retry: false });
  const limit = data?.usage.find((u) => u.metric === metric)?.limit;
  return `Bạn đã dùng ${limit ? `${limit} ` : "hết "}${WHAT[metric][0]}`;
}

/** Chỉ hiện khi người học tự bấm vào tính năng có giới hạn. */
export function QuotaSheet({ open, onClose, metric }: { open: boolean; onClose: () => void; metric: UsageMetric }) {
  const title = useQuotaTitle(metric, open);
  return (
    <Modal open={open} onClose={onClose} title={title} sheet width={480}>
      <QuotaBody metric={metric} onClose={onClose} />
    </Modal>
  );
}
